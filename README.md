# SupplyChain Sentinel — CognoDB Graph Intelligence

> A full-stack Graph Database application built with **JavaScript (Node.js & React)**, backed by **CognoDB Cloud** (openCypher over Bolt protocol via the official `neo4j-driver`).

---

## Use Case & Problem Statement

Modern enterprise applications rely on complex, multi-tiered dependency supply chains consisting of microservices, open-source libraries, container runtime environments, cloud infrastructure, and third-party vendor maintainers.

When a critical zero-day vulnerability strikes (e.g., **Log4Shell / CVE-2021-44228** or the **XZ-Utils Supply Chain Backdoor / CVE-2024-3094**), security and DevOps engineers need to answer critical questions instantly:
1. **Multi-Hop Blast Radius**: *Which high-level customer-facing applications are transitively impacted across 2, 3, 4, or 5 levels of dependencies?*
2. **Single Point of Failure (SPOF)**: *Which third-party vendors maintain open-source packages across our entire microservice ecosystem?*
3. **Mitigation Traversal**: *What is the shortest structural dependency path from an entrypoint service to the vulnerable package?*

---

## Why a Graph Database?

### The Failure of Relational Databases (SQL)
In a relational database (e.g., PostgreSQL or MySQL), modeling transitive software dependencies requires self-referencing foreign keys across tables (`applications`, `services`, `libraries`, `vulnerabilities`).

Querying an arbitrarily deep dependency graph in SQL requires **Common Table Expressions (`WITH RECURSIVE`)** or fixed multi-table JOINs:
- **Performance Degradation**: Recursive SQL joins perform exponential disk/memory reads as tree depth increases.
- **Awkward Syntax**: Writing SQL for variable-length paths with conditional edge properties (e.g., matching runtime vs dev dependencies or filtering environments) requires complex recursive union queries that are error-prone and hard to maintain.
- **Cyclic Traps**: Recursive CTEs in SQL require manual cycle detection logic to avoid infinite query loops on cyclical package dependencies.

### The Power of Graph Databases (CognoDB / openCypher)
In **CognoDB Cloud** (speaking openCypher over Bolt), connections are first-class primitives. Traversing dynamic multi-hop paths is concise, native, and blazingly fast:

```cypher
/* Multi-Hop Blast Radius in openCypher: Traversing 1 to 5 hops natively */
MATCH (v:Vulnerability {cveId: 'CVE-2021-44228'})
MATCH path = (app:Application)-[:COMPOSED_OF|DEPENDS_ON|DEPLOYED_ON*1..5]->(target)
WHERE (target)-[:HAS_VULNERABILITY]->(v) OR target = v
RETURN app.name AS Application, length(path) AS HopDepth, nodes(path) AS ImpactChain
```

---

## Graph Data Model

### Diagram (Mermaid)

```mermaid
graph TD
    App[Application<br/>id, name, environment, tier] -->|COMPOSED_OF| Srv[Service<br/>id, name, language, framework]
    Srv -->|DEPENDS_ON| Lib[Library<br/>id, name, version, ecosystem]
    Lib -->|DEPENDS_ON| Lib2[Library<br/>transitive dependency]
    Srv -->|DEPLOYED_ON| Infra[Infrastructure<br/>id, name, type, region]
    Lib -->|HAS_VULNERABILITY| CVE[Vulnerability<br/>id, cveId, severity, cvssScore]
    Infra -->|HAS_VULNERABILITY| CVE
    Lib -->|MAINTAINED_BY| Ven[Vendor<br/>id, name, trustScore, riskLevel]

    style App fill:#6366f1,stroke:#ffffff,color:#ffffff
    style Srv fill:#06b6d4,stroke:#ffffff,color:#ffffff
    style Lib fill:#3b82f6,stroke:#ffffff,color:#ffffff
    style Lib2 fill:#3b82f6,stroke:#ffffff,color:#ffffff
    style Infra fill:#10b981,stroke:#ffffff,color:#ffffff
    style CVE fill:#f43f5e,stroke:#ffffff,color:#ffffff
    style Ven fill:#a855f7,stroke:#ffffff,color:#ffffff
```

### Nodes & Labels
- `Application`: Top-level business service (`Global Payment Gateway`, `Customer Banking Portal`).
- `Service`: Microservice backends (`Auth Service`, `Payment Processing Core`, `Risk Engine`).
- `Library`: Open-source dependencies (`express-jwt`, `log4j-core`, `xz-utils`, `jsonwebtoken`).
- `Infrastructure`: Cloud hosting (`AWS Production K8s Cluster`, `EU EC2 Fleet`).
- `Vulnerability`: Zero-day CVE records (`CVE-2021-44228 Log4Shell`, `CVE-2024-3094 XZ Backdoor`).
- `Vendor`: Third-party maintainers (`Apache Software Foundation`, `OpenJS Foundation`).

---

## Quick Start & Installation

### 1. Prerequisites
- Node.js (v18 or higher)
- npm

### 2. Environment Setup
Clone the repository and install root and client dependencies:

```bash
# Install root backend dependencies
npm install

# Install client dependencies
cd client && npm install && cd ..
```

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

---

## Step-by-Step CognoDB Cloud Setup

1. **Create an Account**: Navigate to [https://console.cognodb.cloud/signup](https://console.cognodb.cloud/signup) and create a free account (no credit card required).
2. **Create a Free Instance**: In the CognoDB Console, click **Create Free Instance (c0)** and choose a region. It provisions in under 60 seconds.
3. **Copy Connection Details**: Note the connection URI of the form:
   `bolt+s://<instance-id>.databases.cognodb.cloud`
   and copy your generated password for user `cognodb`.
4. **Update `.env`**:
   ```env
   COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
   COGNODB_USER=cognodb
   COGNODB_PASSWORD=your_saved_password
   ```

---

## Database Seeding

Run the seed script to automatically clean, create index constraints, and populate CognoDB Cloud with initial graph nodes and typed relationships:

```bash
npm run seed
```

---

## Running the Application

Launch both the Express server and Vite React dashboard concurrently:

```bash
npm run dev
```

- **Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:5000/api](http://localhost:5000/api)

> **Note**: If CognoDB Cloud credentials are not configured, the application gracefully operates in **Demo/Mock Mode** using the embedded in-memory graph driver, ensuring instant evaluation.

---

## Key openCypher Queries Explained

### 1. Multi-Hop Blast Radius Analysis (2-5 Hops)
```cypher
MATCH (v:Vulnerability {cveId: $cveId})
MATCH path = (app:Application)-[:COMPOSED_OF|DEPENDS_ON|DEPLOYED_ON*1..5]->(target)
WHERE (target)-[:HAS_VULNERABILITY]->(v) OR target = v
RETURN app, path, nodes(path) AS nodes, relationships(path) AS rels
```
*Explanation*: Starts at a target CVE, traverses up to 5 levels backward through nested libraries, microservices, and applications, returning the exact impacted blast radius path.

### 2. Vendor Single Point of Failure (SPOF) Risk
```cypher
MATCH (v:Vendor)<-[:MAINTAINED_BY]-(l:Library)<-[:DEPENDS_ON*1..4]-(s:Service)<-[:COMPOSED_OF]-(app:Application)
RETURN v.name AS vendor, v.riskLevel AS riskLevel, count(DISTINCT app) AS affectedApps, collect(DISTINCT app.name) AS appNames
ORDER BY affectedApps DESC
```
*Explanation*: Aggregates maintainer trust across multi-hop library ecosystems to highlight vendor concentration risks across core business apps.

---

## Repository Structure

```
Wexa.ai/
├── package.json            # Backend scripts & dependencies
├── .env.example            # CognoDB connection environment template
├── README.md               # Detailed project documentation & Cypher breakdown
├── scripts/
│   └── seed.js             # Parameterized CognoDB database seeder script
├── server/
│   ├── index.js            # Express REST API server
│   ├── db.js               # CognoDB driver module (neo4j-driver)
│   ├── queries.js          # Parameterized openCypher query execution
│   └── mockGraphData.js    # Fallback graph dataset for offline demo
└── client/                 # Vite + React Frontend Dashboard
    ├── src/
    │   ├── App.jsx         # Main dashboard workspace
    │   ├── index.css       # Glassmorphism dark mode design system
    │   ├── components/
    │   │   ├── GraphCanvas.jsx        # Vis.js 2D force-directed graph visualizer
    │   │   ├── BlastRadiusPanel.jsx   # Multi-hop CVE analyzer
    │   │   ├── VendorRiskPanel.jsx    # Vendor SPOF dashboard
    │   │   ├── CypherConsole.jsx      # Live interactive Cypher query runner
    │   │   └── DatabaseConfigModal.jsx# Live CognoDB connection settings modal
    │   └── api.js          # REST API helper
```
