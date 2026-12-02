/**
 * Skill vocabulary for requirement detection. `group` links technologies that count as a
 * close match for each other (e.g. AWS ↔ GCP): having one means the other is learnable fast.
 * `p` is a regex source (case-insensitive) matched with word-ish boundaries.
 */
export type Term = { name: string; p: string; group?: string; implies?: string[] };

export const TERMS: Term[] = [
  // Languages
  { name: "JavaScript", p: "javascript|(?<![.\\w])js\\b|ecmascript", group: "js" },
  { name: "TypeScript", p: "typescript|(?<![.\\w])ts\\b", group: "js", implies: ["JavaScript"] },
  { name: "Python", p: "python" },
  { name: "Java", p: "\\bjava\\b(?!\\s*script)", group: "jvm" },
  { name: "Kotlin", p: "kotlin", group: "jvm" },
  { name: "Scala", p: "\\bscala\\b", group: "jvm" },
  { name: "C#", p: "c#|c sharp", group: "dotnet" },
  { name: ".NET", p: "\\.net\\b|dotnet|asp\\.net", group: "dotnet" },
  { name: "C++", p: "c\\+\\+|\\bcpp\\b", group: "c" },
  { name: "C", p: "\\bc\\b(?![#+])", group: "c" },
  { name: "Go", p: "\\bgolang\\b|\\bgo\\b(?=\\s*(?:lang|developer|engineer|,|/|\\)))", group: "go" },
  { name: "Rust", p: "\\brust\\b" },
  { name: "Ruby", p: "\\bruby\\b|\\brails\\b" },
  { name: "PHP", p: "\\bphp\\b|laravel" },
  { name: "Swift", p: "\\bswift\\b", group: "ios" },
  { name: "Objective-C", p: "objective[- ]?c", group: "ios" },
  { name: "Dart", p: "\\bdart\\b|flutter", group: "mobile-x" },
  { name: "SQL", p: "\\bsql\\b" },
  { name: "Bash", p: "\\bbash\\b|shell script" },
  { name: "R", p: "\\bR\\b(?= |,|/)" },
  // Frontend
  { name: "React", p: "react(?:\\.js|js)?\\b(?! native)", group: "fe-fw" },
  { name: "Angular", p: "angular", group: "fe-fw" },
  { name: "Vue", p: "\\bvue(?:\\.js|js)?\\b", group: "fe-fw" },
  { name: "Next.js", p: "next\\.js|nextjs", group: "fe-meta", implies: ["React", "JavaScript"] },
  { name: "HTML/CSS", p: "\\bhtml5?\\b|\\bcss3?\\b|sass|scss", group: "web" },
  { name: "Tailwind", p: "tailwind", group: "web" },
  { name: "Redux", p: "redux" },
  { name: "React Native", p: "react native", group: "mobile-x", implies: ["React", "JavaScript"] },
  // Backend frameworks
  { name: "Node.js", p: "node(?:\\.js|js)?\\b", group: "js-be", implies: ["JavaScript"] },
  { name: "Express", p: "express(?:\\.js|js)?\\b", group: "js-be", implies: ["Node.js", "JavaScript"] },
  { name: "NestJS", p: "nest(?:\\.js|js)\\b", group: "js-be", implies: ["Node.js", "TypeScript", "JavaScript"] },
  { name: "Django", p: "django", group: "py-web", implies: ["Python"] },
  { name: "Flask", p: "flask", group: "py-web", implies: ["Python"] },
  { name: "FastAPI", p: "fastapi", group: "py-web", implies: ["Python"] },
  { name: "Spring", p: "spring(?: boot)?", group: "jvm", implies: ["Java"] },
  { name: "GraphQL", p: "graphql" },
  { name: "REST APIs", p: "\\brest(?:ful)?\\b" },
  { name: "Microservices", p: "micro[- ]?services" },
  // Data stores
  { name: "PostgreSQL", p: "postgres(?:ql)?", group: "rdbms", implies: ["SQL"] },
  { name: "MySQL", p: "mysql|mariadb", group: "rdbms", implies: ["SQL"] },
  { name: "SQL Server", p: "sql server|mssql|t-sql", group: "rdbms", implies: ["SQL"] },
  { name: "Oracle", p: "\\boracle\\b", group: "rdbms", implies: ["SQL"] },
  { name: "MongoDB", p: "mongo(?:db)?", group: "nosql" },
  { name: "DynamoDB", p: "dynamo(?:db)?", group: "nosql" },
  { name: "Cassandra", p: "cassandra", group: "nosql" },
  { name: "Redis", p: "\\bredis\\b", group: "cache" },
  { name: "Elasticsearch", p: "elastic ?search|opensearch|\\belk\\b", group: "search" },
  { name: "Snowflake", p: "snowflake", group: "dwh" },
  { name: "BigQuery", p: "bigquery", group: "dwh" },
  { name: "Redshift", p: "redshift", group: "dwh" },
  // Cloud & infra
  { name: "AWS", p: "\\baws\\b|amazon web services", group: "cloud" },
  { name: "GCP", p: "\\bgcp\\b|google cloud", group: "cloud" },
  { name: "Azure", p: "\\bazure\\b", group: "cloud" },
  { name: "Docker", p: "docker|containers?\\b", group: "containers" },
  { name: "Kubernetes", p: "kubernetes|\\bk8s\\b|\\beks\\b|\\bgke\\b|\\baks\\b", group: "orchestration", implies: ["Docker"] },
  { name: "Terraform", p: "terraform", group: "iac" },
  { name: "Pulumi", p: "pulumi", group: "iac" },
  { name: "CloudFormation", p: "cloudformation", group: "iac" },
  { name: "Ansible", p: "ansible", group: "config" },
  { name: "Linux", p: "linux|unix" },
  { name: "CI/CD", p: "ci/cd|ci\\s*\\/\\s*cd|continuous integration", group: "ci" },
  { name: "Jenkins", p: "jenkins", group: "ci" },
  { name: "GitHub Actions", p: "github actions", group: "ci" },
  { name: "GitLab CI", p: "gitlab", group: "ci" },
  { name: "Git", p: "\\bgit\\b" },
  { name: "Kafka", p: "kafka", group: "mq" },
  { name: "RabbitMQ", p: "rabbitmq", group: "mq" },
  { name: "SQS", p: "\\bsqs\\b|pub/?sub", group: "mq" },
  { name: "Serverless", p: "serverless|lambda", group: "serverless" },
  { name: "Datadog", p: "datadog", group: "observability" },
  { name: "Prometheus", p: "prometheus", group: "observability" },
  { name: "Grafana", p: "grafana", group: "observability" },
  // Data & ML
  { name: "Spark", p: "\\bspark\\b|pyspark", group: "bigdata" },
  { name: "Airflow", p: "airflow", group: "orchestration-data" },
  { name: "dbt", p: "\\bdbt\\b", group: "dwh" },
  { name: "Pandas", p: "pandas", group: "py-data", implies: ["Python"] },
  { name: "Machine Learning", p: "machine learning|\\bml\\b", group: "ml" },
  { name: "Deep Learning", p: "deep learning|neural network", group: "ml" },
  { name: "PyTorch", p: "pytorch", group: "ml-fw" },
  { name: "TensorFlow", p: "tensorflow|keras", group: "ml-fw" },
  { name: "LLMs", p: "\\bllms?\\b|large language model|genai|generative ai|rag\\b", group: "ml" },
  { name: "Tableau", p: "tableau", group: "bi" },
  { name: "Power BI", p: "power ?bi", group: "bi" },
  { name: "Looker", p: "looker", group: "bi" },
  { name: "Excel", p: "\\bexcel\\b" },
  // QA
  { name: "Selenium", p: "selenium", group: "e2e" },
  { name: "Cypress", p: "cypress", group: "e2e" },
  { name: "Playwright", p: "playwright", group: "e2e" },
  { name: "Automation testing", p: "test automation|automation testing|qa automation", group: "qa" },
  // Security
  { name: "Network security", p: "network security|firewall", group: "sec" },
  { name: "SIEM", p: "\\bsiem\\b|splunk|qradar", group: "sec" },
  { name: "Penetration testing", p: "penetration test|pen ?test", group: "sec" },
  // Product & design
  { name: "Figma", p: "figma", group: "design" },
  { name: "Jira", p: "\\bjira\\b", group: "pm-tools" },
  { name: "Agile/Scrum", p: "agile|scrum|kanban", group: "pm" },
  { name: "Product management", p: "product management|product manager", group: "pm" },
  // Languages (spoken)
  { name: "English", p: "english|אנגלית" },
  { name: "Hebrew", p: "hebrew|עברית" },
];

const COMPILED = TERMS.map((t) => ({ ...t, re: new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${t.p})`, "iu") }));

/** All vocabulary terms mentioned in a text. */
export function findTerms(text: string): Term[] {
  return COMPILED.filter((t) => t.re.test(text)).map(({ name, p, group, implies }) => ({ name, p, group, implies }));
}

/** Map free-text labels (facts, board skill tags) to vocabulary terms. */
export function termsFromLabels(labels: string[]): Term[] {
  const out = new Map<string, Term>();
  for (const label of labels) for (const t of findTerms(` ${label} `)) out.set(t.name, t);
  // Add what a skill implies (PostgreSQL ⇒ SQL, Django ⇒ Python): knowledge you demonstrably have.
  for (const t of [...out.values()])
    for (const name of t.implies ?? []) {
      const implied = TERMS.find((x) => x.name === name);
      if (implied && !out.has(name)) out.set(name, implied);
    }
  return [...out.values()];
}
