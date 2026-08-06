const neo4j = require('neo4j-driver');
require('dotenv').config();

// Default CognoDB Cloud credentials from environment variables
let currentConfig = {
  uri: process.env.COGNODB_URI || 'bolt+s://demo.databases.cognodb.cloud',
  user: process.env.COGNODB_USER || 'cognodb',
  password: process.env.COGNODB_PASSWORD || 'password',
};

let driver = null;
let isConnected = false;
let connectionError = null;

/**
 * Get or initialize the Neo4j/CognoDB driver
 */
function getDriver(overrideConfig = null) {
  if (overrideConfig) {
    currentConfig = { ...currentConfig, ...overrideConfig };
    if (driver) {
      driver.close().catch(() => {});
      driver = null;
    }
  }

  if (!driver) {
    try {
      // CognoDB Cloud speaks openCypher over Bolt protocol (Bolt 5.0-5.4)
      // Neo4j driver works natively with bolt+s:// or bolt:// URIs
      driver = neo4j.driver(
        currentConfig.uri,
        neo4j.auth.basic(currentConfig.user, currentConfig.password),
        {
          maxConnectionPoolSize: 50,
          connectionTimeout: 3000,
          maxConnectionLifetime: 3 * 60 * 1000,
          logging: {
            level: 'info',
            logger: (level, message) => {
              if (level === 'error') console.error(`[CognoDB Driver]: ${message}`);
            }
          }
        }
      );
    } catch (err) {
      connectionError = err.message;
      driver = null;
    }
  }

  return driver;
}

/**
 * Test database connectivity to CognoDB Cloud
 */
async function testConnection(config = null) {
  const drv = getDriver(config);
  if (!drv) {
    return { success: false, error: connectionError || 'Failed to instantiate driver' };
  }

  const session = drv.session();
  try {
    const result = await session.run('RETURN 1 AS connected');
    const connected = result.records[0].get('connected').toNumber() === 1;
    isConnected = true;
    connectionError = null;
    return {
      success: true,
      message: 'Successfully connected to CognoDB Cloud instance',
      uri: currentConfig.uri,
      user: currentConfig.user
    };
  } catch (err) {
    isConnected = false;
    connectionError = err.message;
    return {
      success: false,
      error: err.message,
      uri: currentConfig.uri,
      user: currentConfig.user,
      details: 'Unable to reach CognoDB Cloud. Verify your URI (bolt+s://...), user (cognodb), and password.'
    };
  } finally {
    await session.close();
  }
}

/**
 * Helper to execute Cypher queries safely inside a session
 * @param {string} cypherQuery - OpenCypher query string
 * @param {object} params - Query parameters (prevents Cypher injection)
 */
async function executeCypher(cypherQuery, params = {}) {
  const drv = getDriver();
  if (!drv) {
    throw new Error('Database driver not initialized');
  }

  const session = drv.session();
  try {
    const result = await session.run(cypherQuery, params);
    return result;
  } finally {
    await session.close();
  }
}

/**
 * Close driver pool on application shutdown
 */
async function closeDriver() {
  if (driver) {
    await driver.close();
    driver = null;
  }
}

function getConfig() {
  return {
    ...currentConfig,
    passwordMasked: currentConfig.password ? '••••••••' : ''
  };
}

module.exports = {
  getDriver,
  testConnection,
  executeCypher,
  closeDriver,
  getConfig
};
