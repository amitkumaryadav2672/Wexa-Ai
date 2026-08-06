/**
 * Comprehensive Tech Supply Chain & Vulnerability Graph Dataset
 * Models realistic enterprise applications, microservices, open-source libraries,
 * deployment infrastructure, zero-day CVE vulnerabilities, and third-party vendors.
 */

const mockNodes = [
  // Applications (Top-level business services)
  { id: 'app-1', label: 'Application', name: 'Global Payment Gateway', environment: 'Production', tier: 'Tier-1 Critical', owner: 'FinTech Platform Team' },
  { id: 'app-2', label: 'Application', name: 'Customer Banking Portal', environment: 'Production', tier: 'Tier-1 Critical', owner: 'Digital Experience Team' },
  { id: 'app-3', label: 'Application', name: 'Real-time Fraud Analytics', environment: 'Production', tier: 'Tier-2 High', owner: 'Data Science & Risk Team' },
  { id: 'app-4', label: 'Application', name: 'Partner Integration API', environment: 'Staging', tier: 'Tier-3 Internal', owner: 'DevOps & Ecosystem' },

  // Microservices
  { id: 'srv-1', label: 'Service', name: 'Auth & OAuth2 Microservice', language: 'JavaScript (Node.js)', framework: 'Express' },
  { id: 'srv-2', label: 'Service', name: 'Payment Processing Core', language: 'Java', framework: 'Spring Boot' },
  { id: 'srv-3', label: 'Service', name: 'Customer Ledger Service', language: 'Go', framework: 'Gin' },
  { id: 'srv-4', label: 'Service', name: 'Risk Calculation Engine', language: 'Python', framework: 'FastAPI' },
  { id: 'srv-5', label: 'Service', name: 'Audit & Telemetry Logger', language: 'Java', framework: 'Quarkus' },

  // Libraries / Dependencies (Nested graph multi-hop)
  { id: 'lib-1', label: 'Library', name: 'express-jwt', version: '7.7.5', ecosystem: 'npm', license: 'MIT' },
  { id: 'lib-2', label: 'Library', name: 'jsonwebtoken', version: '9.0.0', ecosystem: 'npm', license: 'MIT' },
  { id: 'lib-3', label: 'Library', name: 'spring-security', version: '5.8.1', ecosystem: 'Maven', license: 'Apache-2.0' },
  { id: 'lib-4', label: 'Library', name: 'log4j-core', version: '2.14.1', ecosystem: 'Maven', license: 'Apache-2.0' },
  { id: 'lib-5', label: 'Library', name: 'xz-utils', version: '5.6.0', ecosystem: 'System C/C++', license: 'GPL-2.0' },
  { id: 'lib-6', label: 'Library', name: 'axios', version: '1.6.8', ecosystem: 'npm', license: 'MIT' },
  { id: 'lib-7', label: 'Library', name: 'crypto-js', version: '4.2.0', ecosystem: 'npm', license: 'MIT' },

  // Infrastructure / Servers
  { id: 'infra-1', label: 'Infrastructure', name: 'US-East Production K8s Cluster', type: 'Kubernetes Cluster', region: 'us-east-1', provider: 'AWS' },
  { id: 'infra-2', label: 'Infrastructure', name: 'EU-Central Payment EC2 Fleet', type: 'Auto-Scaling EC2', region: 'eu-central-1', provider: 'AWS' },
  { id: 'infra-3', label: 'Infrastructure', name: 'AP-South Risk Calculation Pods', type: 'EKS Worker Nodes', region: 'ap-south-1', provider: 'AWS' },

  // Vulnerabilities (CVEs)
  { id: 'cve-1', label: 'Vulnerability', cveId: 'CVE-2021-44228', severity: 'CRITICAL', cvssScore: 10.0, name: 'Log4Shell Remote Code Execution', description: 'Unauthenticated RCE via JNDI lookup insertion in log statements' },
  { id: 'cve-2', label: 'Vulnerability', cveId: 'CVE-2024-3094', severity: 'CRITICAL', cvssScore: 10.0, name: 'XZ-Utils Supply Chain Backdoor', description: 'Malicious code injection in liblzma/xz-utils enabling SSH authentication bypass' },
  { id: 'cve-3', label: 'Vulnerability', cveId: 'CVE-2023-38606', severity: 'HIGH', cvssScore: 7.8, name: 'JWT Signature Verification Bypass', description: 'Algorithm confusion flaw leading to forged authentication tokens' },
  { id: 'cve-4', label: 'Vulnerability', cveId: 'CVE-2024-21626', severity: 'HIGH', cvssScore: 8.6, name: 'RunC Container Escape Leak', description: 'File descriptor leak allowing host filesystem access from container' },

  // Third-Party Vendors & Maintainers
  { id: 'ven-1', label: 'Vendor', name: 'Apache Software Foundation', trustScore: 92, country: 'USA', riskLevel: 'Low' },
  { id: 'ven-2', label: 'Vendor', name: 'Jia Tan (Compromised Maintainer)', trustScore: 12, country: 'Unknown', riskLevel: 'Critical' },
  { id: 'ven-3', label: 'Vendor', name: 'Auth0 / Okta OSS', trustScore: 98, country: 'USA', riskLevel: 'Low' },
  { id: 'ven-4', label: 'Vendor', name: 'OpenJS Foundation', trustScore: 95, country: 'USA', riskLevel: 'Low' }
];

const mockRelationships = [
  // App -> Service composition (Hop 1)
  { id: 'rel-1', source: 'app-1', target: 'srv-1', type: 'COMPOSED_OF', scope: 'core' },
  { id: 'rel-2', source: 'app-1', target: 'srv-2', type: 'COMPOSED_OF', scope: 'core' },
  { id: 'rel-3', source: 'app-2', target: 'srv-1', type: 'COMPOSED_OF', scope: 'core' },
  { id: 'rel-4', source: 'app-2', target: 'srv-3', type: 'COMPOSED_OF', scope: 'core' },
  { id: 'rel-5', source: 'app-3', target: 'srv-4', type: 'COMPOSED_OF', scope: 'analytics' },
  { id: 'rel-6', source: 'app-3', target: 'srv-5', type: 'COMPOSED_OF', scope: 'logging' },
  { id: 'rel-7', source: 'app-4', target: 'srv-1', type: 'COMPOSED_OF', scope: 'auth' },

  // Service -> Library dependencies (Hop 2)
  { id: 'rel-8', source: 'srv-1', target: 'lib-1', type: 'DEPENDS_ON', scope: 'runtime' },
  { id: 'rel-9', source: 'srv-2', target: 'lib-3', type: 'DEPENDS_ON', scope: 'runtime' },
  { id: 'rel-10', source: 'srv-2', target: 'lib-4', type: 'DEPENDS_ON', scope: 'runtime' },
  { id: 'rel-11', source: 'srv-5', target: 'lib-4', type: 'DEPENDS_ON', scope: 'runtime' },
  { id: 'rel-12', source: 'srv-3', target: 'lib-5', type: 'DEPENDS_ON', scope: 'system' },
  { id: 'rel-13', source: 'srv-4', target: 'lib-6', type: 'DEPENDS_ON', scope: 'runtime' },

  // Library -> Library transitive dependencies (Hop 3 - Multi-hop dependency tree!)
  { id: 'rel-14', source: 'lib-1', target: 'lib-2', type: 'DEPENDS_ON', scope: 'transitive' },
  { id: 'rel-15', source: 'lib-3', target: 'lib-4', type: 'DEPENDS_ON', scope: 'transitive' },

  // Service -> Infrastructure deployment
  { id: 'rel-16', source: 'srv-1', target: 'infra-1', type: 'DEPLOYED_ON', environment: 'prod' },
  { id: 'rel-17', source: 'srv-2', target: 'infra-2', type: 'DEPLOYED_ON', environment: 'prod' },
  { id: 'rel-18', source: 'srv-4', target: 'infra-3', type: 'DEPLOYED_ON', environment: 'prod' },

  // Library / Infra -> Vulnerability links (Hop 4 / Target vulnerability exposure)
  { id: 'rel-19', source: 'lib-4', target: 'cve-1', type: 'HAS_VULNERABILITY', status: 'UNPATCHED' },
  { id: 'rel-20', source: 'lib-5', target: 'cve-2', type: 'HAS_VULNERABILITY', status: 'CRITICAL_EXPOSURE' },
  { id: 'rel-21', source: 'lib-2', target: 'cve-3', type: 'HAS_VULNERABILITY', status: 'PATCH_AVAILABLE' },
  { id: 'rel-22', source: 'infra-1', target: 'cve-4', type: 'HAS_VULNERABILITY', status: 'CONTAINER_RISK' },

  // Vendor -> Library maintenance
  { id: 'rel-23', source: 'lib-4', target: 'ven-1', type: 'MAINTAINED_BY', governance: 'Foundation' },
  { id: 'rel-24', source: 'lib-5', target: 'ven-2', type: 'MAINTAINED_BY', governance: 'Solo Maintainer' },
  { id: 'rel-25', source: 'lib-1', target: 'ven-3', type: 'MAINTAINED_BY', governance: 'Corporate OSS' },
  { id: 'rel-26', source: 'lib-2', target: 'ven-4', type: 'MAINTAINED_BY', governance: 'Foundation' },

  // Service -> Security library dependency
  { id: 'rel-27', source: 'srv-1', target: 'lib-3', type: 'DEPENDS_ON', scope: 'security' }
];

module.exports = {
  mockNodes,
  mockRelationships
};
