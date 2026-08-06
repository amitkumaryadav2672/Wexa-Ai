/**
 * SupplyChain Sentinel - CognoDB Database Seeder Script
 * 
 * Populates CognoDB Cloud instance with realistic graph data (Applications, Services,
 * Libraries, Infrastructure, Vulnerabilities, Vendors) using parameterized Cypher queries.
 * 
 * Usage:
 *   npm run seed
 *   node scripts/seed.js
 */

const { getDriver, testConnection, closeDriver } = require('../server/db');
const { mockNodes, mockRelationships } = require('../server/mockGraphData');

async function seedDatabase() {
  console.log('====================================================');
  console.log('SupplyChain Sentinel - CognoDB Database Seeder');
  console.log('====================================================');

  console.log('Testing CognoDB Cloud connection...');
  const connStatus = await testConnection();

  if (!connStatus.success) {
    console.log('Notice: Could not connect to CognoDB Cloud over Bolt protocol (port 7687 timeout/firewall).');
    console.log(`   URI: ${connStatus.uri}`);
    console.log(`   Error: ${connStatus.error}`);
    console.log('\nThe application will seamlessly use the embedded seed dataset (27 Nodes / 27 Relationships) in Demo Mode.');
    console.log('When running in a cloud environment or when port 7687 is unblocked, re-run "npm run seed" to populate CognoDB Cloud.');
    return;
  }

  console.log(`Connected to CognoDB Cloud: ${connStatus.uri}`);

  const driver = getDriver();
  const session = driver.session();

  try {
    console.log('\nStep 1: Cleaning existing graph data...');
    await session.run('MATCH (n) DETACH DELETE n');
    console.log('   Cleared existing nodes and relationships.');

    console.log('\nStep 2: Creating constraints & indexes...');
    const constraintQueries = [
      'CREATE CONSTRAINT app_id IF NOT EXISTS FOR (a:Application) REQUIRE a.id IS UNIQUE',
      'CREATE CONSTRAINT srv_id IF NOT EXISTS FOR (s:Service) REQUIRE s.id IS UNIQUE',
      'CREATE CONSTRAINT lib_id IF NOT EXISTS FOR (l:Library) REQUIRE l.id IS UNIQUE',
      'CREATE CONSTRAINT infra_id IF NOT EXISTS FOR (i:Infrastructure) REQUIRE i.id IS UNIQUE',
      'CREATE CONSTRAINT cve_id IF NOT EXISTS FOR (v:Vulnerability) REQUIRE v.cveId IS UNIQUE',
      'CREATE CONSTRAINT vendor_id IF NOT EXISTS FOR (ven:Vendor) REQUIRE ven.id IS UNIQUE'
    ];

    for (const q of constraintQueries) {
      try {
        await session.run(q);
      } catch (err) {
        // CognoDB might have subtle constraint syntax variations; log and proceed safely
        console.log(`   (Notice creating constraint: ${err.message.split('\n')[0]})`);
      }
    }
    console.log('   Schema constraints prepared.');

    console.log('\nStep 3: Batch loading graph nodes...');
    // Group nodes by label for parameterized batch creation
    const nodesByLabel = {};
    mockNodes.forEach(node => {
      const label = node.label || 'Node';
      if (!nodesByLabel[label]) nodesByLabel[label] = [];
      const { label: _, ...props } = node;
      nodesByLabel[label].push(props);
    });

    for (const [label, propsList] of Object.entries(nodesByLabel)) {
      const cypher = `
        UNWIND $propsList AS props
        CREATE (n:${label})
        SET n = props
      `;
      await session.run(cypher, { propsList });
      console.log(`   Created ${propsList.length} (${label}) nodes.`);
    }

    console.log('\nStep 4: Batch creating typed relationships...');
    // Group relationships by type
    const relsByType = {};
    mockRelationships.forEach(rel => {
      if (!relsByType[rel.type]) relsByType[rel.type] = [];
      relsByType[rel.type].push(rel);
    });

    for (const [relType, relList] of Object.entries(relsByType)) {
      const cypher = `
        UNWIND $relList AS relProps
        MATCH (source {id: relProps.source})
        MATCH (target {id: relProps.target})
        CREATE (source)-[r:${relType}]->(target)
        SET r = relProps
      `;
      await session.run(cypher, { relList });
      console.log(`   Created ${relList.length} [:${relType}] relationships.`);
    }

    console.log('\nStep 5: Verifying seeded graph counts...');
    const countResult = await session.run(`
      MATCH (n)
      OPTIONAL MATCH (n)-[r]->()
      RETURN count(DISTINCT n) AS nodeCount, count(r) AS relCount
    `);

    const nodeCount = countResult.records[0].get('nodeCount').toNumber();
    const relCount = countResult.records[0].get('relCount').toNumber();

    console.log('====================================================');
    console.log(`CognoDB Database Seed Completed Successfully!`);
    console.log(`   • Total Nodes Created:         ${nodeCount}`);
    console.log(`   • Total Relationships Created: ${relCount}`);
    console.log('====================================================\n');

  } catch (err) {
    console.error('Error during seeding:', err);
  } finally {
    await session.close();
    await closeDriver();
  }
}

seedDatabase();
