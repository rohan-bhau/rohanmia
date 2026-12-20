'use client';

import React from 'react';
import { 
  SiNextdotjs, 
  SiReact, 
  SiTypescript, 
  SiTailwindcss, 
  SiPostgresql, 
  SiMongodb, 
  SiNodedotjs, 
  SiExpress, 
  SiPrisma, 
  SiGit, 
  SiDocker, 
  SiRedux, 
  SiFramer,
  SiJavascript,
  SiHtml5,
  SiCss,
  SiVercel,
  SiSupabase,
  SiFigma,
  SiRedis,
  SiStripe,
  SiCloudinary,
  SiJsonwebtokens,
  SiSocketdotio,
  SiZod,
  SiGoogle,
  SiPostman,
  SiGithub,
  SiLinux,
  SiVscodium,
  SiBun,
  SiGraphql,
  SiSass,
  SiVuedotjs,
  SiSvelte,
  SiPython,
  SiGo,
  SiRust,
  SiFirebase,
  SiVite,
  SiTurborepo,
  SiKubernetes,
  SiOpenai,
  SiPnpm,
  SiYarn,
  SiNginx,
  SiNpm,
  SiNestjs,
  SiFastapi,
  SiDjango,
  SiFlask,
  SiMysql,
  SiSqlite,
  SiDrizzle,
  SiClerk,
  SiShadcnui,
  SiWebpack,
  SiBabel,
  SiJest,
  SiCypress,
  SiVitest,
  SiMongoose,
  SiResend,
  SiPusher,
  SiApachekafka,
  SiRabbitmq,
  SiApachecassandra,
  SiApachespark,
  SiApacheairflow,
  SiElasticsearch,
  SiClickhouse,
  SiPrometheus,
  SiGrafana,
  SiTerraform,
  SiAnsible,
  SiOpentelemetry,
  SiCplusplus,
  SiKotlin,
  SiSwift,
  SiDart,
  SiFlutter,
  SiAndroid,
  SiApple,
  SiExpo,
  SiIonic,
  SiNuxt,
  SiAngular,
  SiAstro,
  SiRemix,
  SiBootstrap,
  SiJquery,
  SiReactquery,
  SiFastify,
  SiSpringboot,
  SiC,
  SiDotnet,
  SiPhp,
  SiLaravel,
  SiRuby,
  SiRubyonrails,
  SiElixir,
  SiPhoenixframework,
  SiApacheflink,
  SiCelery,
  SiMariadb,
  SiNeo4J,
  SiGooglecloud,
  SiGitlab,
  SiLeaflet
} from 'react-icons/si';
import { FaAws } from 'react-icons/fa6';
import { Code2, Cpu, Database, Server, Laptop, Monitor, LineChart, ShieldCheck, Sparkles, Globe, Layers, Mail } from 'lucide-react';

interface TechBadgeProps {
  name: string;
  iconSlug?: string;
  brandColor?: string;
  size?: 'sm' | 'md';
  className?: string;
}

const ICON_MAP: Record<string, { icon: React.ComponentType<{ size?: number; style?: React.CSSProperties; className?: string }>; color: string }> = {
  'Next.js': { icon: SiNextdotjs, color: '#ffffff' },
  'Next.js 16': { icon: SiNextdotjs, color: '#ffffff' },
  'Next.js 16 (App Router)': { icon: SiNextdotjs, color: '#ffffff' },
  'React': { icon: SiReact, color: '#61DAFB' },
  'React 19': { icon: SiReact, color: '#61DAFB' },
  'React Flow': { icon: SiReact, color: '#61DAFB' },
  'TypeScript': { icon: SiTypescript, color: '#3178C6' },
  'JavaScript': { icon: SiJavascript, color: '#F7DF1E' },
  'Tailwind CSS': { icon: SiTailwindcss, color: '#06B6D4' },
  'Tailwind CSS v4': { icon: SiTailwindcss, color: '#06B6D4' },
  'Tailwind v4': { icon: SiTailwindcss, color: '#06B6D4' },
  'PostgreSQL': { icon: SiPostgresql, color: '#4169E1' },
  'MongoDB': { icon: SiMongodb, color: '#47A248' },
  'Node.js': { icon: SiNodedotjs, color: '#339933' },
  'Express': { icon: SiExpress, color: '#ffffff' },
  'Express.js': { icon: SiExpress, color: '#ffffff' },
  'Prisma': { icon: SiPrisma, color: '#5a67d8' },
  'Git': { icon: SiGit, color: '#F05032' },
  'Docker': { icon: SiDocker, color: '#2496ED' },
  'Redux Toolkit': { icon: SiRedux, color: '#764ABC' },
  'Redux Toolkit / RTK Query': { icon: SiRedux, color: '#764ABC' },
  'RTK Query': { icon: SiRedux, color: '#764ABC' },
  'Framer Motion': { icon: SiFramer, color: '#E10098' },
  'Vercel': { icon: SiVercel, color: '#ffffff' },
  'Vercel Edge': { icon: SiVercel, color: '#ffffff' },
  'Vercel Deployment': { icon: SiVercel, color: '#ffffff' },
  'Supabase': { icon: SiSupabase, color: '#3ECF8E' },
  'Figma': { icon: SiFigma, color: '#F24E1E' },
  'Redis': { icon: SiRedis, color: '#DC382D' },
  'Stripe': { icon: SiStripe, color: '#635BFF' },
  'Cloudinary': { icon: SiCloudinary, color: '#3448C5' },
  'JWT': { icon: SiJsonwebtokens, color: '#ffffff' },
  'Socket.io': { icon: SiSocketdotio, color: '#ffffff' },
  'Socket.IO': { icon: SiSocketdotio, color: '#ffffff' },
  'WebSocket': { icon: SiSocketdotio, color: '#ffffff' },
  'HTML5': { icon: SiHtml5, color: '#E34F26' },
  'CSS3': { icon: SiCss, color: '#1572B6' },
  'Zod': { icon: SiZod, color: '#3E67B1' },
  'Nodemailer': { icon: Mail, color: '#22B573' },
  'Google OAuth': { icon: SiGoogle, color: '#4285F4' },
  'Google OAuth 2.0': { icon: SiGoogle, color: '#4285F4' },
  'GitHub OAuth': { icon: SiGithub, color: '#ffffff' },
  'Google Cloud': { icon: SiGooglecloud, color: '#4285F4' },
  'Postman': { icon: SiPostman, color: '#FF6C37' },
  'GitHub': { icon: SiGithub, color: '#ffffff' },
  'Linux': { icon: SiLinux, color: '#FCC624' },
  'VS Code & Antigravity IDE': { icon: SiVscodium, color: '#007ACC' },
  'Dual Display Workstation': { icon: Monitor, color: '#38BDF8' },
  'Bun': { icon: SiBun, color: '#FBF0DF' },
  'GraphQL': { icon: SiGraphql, color: '#E10098' },
  'Sass': { icon: SiSass, color: '#CC6699' },
  'Vue': { icon: SiVuedotjs, color: '#4FC08D' },
  'Vue.js': { icon: SiVuedotjs, color: '#4FC08D' },
  'Svelte': { icon: SiSvelte, color: '#FF3E00' },
  'Python': { icon: SiPython, color: '#3776AB' },
  'Go': { icon: SiGo, color: '#00ADD8' },
  'Golang': { icon: SiGo, color: '#00ADD8' },
  'Rust': { icon: SiRust, color: '#DEA584' },
  'Firebase': { icon: SiFirebase, color: '#FFCA28' },
  'Vite': { icon: SiVite, color: '#646CFF' },
  'Turborepo': { icon: SiTurborepo, color: '#EF4444' },
  'Kubernetes': { icon: SiKubernetes, color: '#326CE5' },
  'OpenAI': { icon: SiOpenai, color: '#10A37F' },
  'AI / LLM': { icon: SiOpenai, color: '#10A37F' },
  'pnpm': { icon: SiPnpm, color: '#F69220' },
  'Yarn': { icon: SiYarn, color: '#2C8EBB' },
  'Nginx': { icon: SiNginx, color: '#009639' },
  'npm': { icon: SiNpm, color: '#CB3837' },
  'NestJS': { icon: SiNestjs, color: '#E0234E' },
  'FastAPI': { icon: SiFastapi, color: '#009688' },
  'Django': { icon: SiDjango, color: '#44B78B' },
  'Flask': { icon: SiFlask, color: '#ffffff' },
  'MySQL': { icon: SiMysql, color: '#4479A1' },
  'SQLite': { icon: SiSqlite, color: '#4FC3F7' },
  'Drizzle': { icon: SiDrizzle, color: '#C5F74F' },
  'Drizzle ORM': { icon: SiDrizzle, color: '#C5F74F' },
  'Clerk': { icon: SiClerk, color: '#6C47FF' },
  'Shadcn': { icon: SiShadcnui, color: '#ffffff' },
  'Shadcn UI': { icon: SiShadcnui, color: '#ffffff' },
  'Webpack': { icon: SiWebpack, color: '#8DD6F9' },
  'Babel': { icon: SiBabel, color: '#F9DC3E' },
  'Jest': { icon: SiJest, color: '#C21325' },
  'Cypress': { icon: SiCypress, color: '#69D3A7' },
  'Vitest': { icon: SiVitest, color: '#FCC72B' },
  'Mongoose': { icon: SiMongoose, color: '#E04F5F' },
  'Resend': { icon: SiResend, color: '#ffffff' },
  'Pusher': { icon: SiPusher, color: '#8B5CF6' },
  'AWS': { icon: FaAws, color: '#FF9900' },
  'Kafka': { icon: SiApachekafka, color: '#E05A47' },
  'Apache Kafka': { icon: SiApachekafka, color: '#E05A47' },
  'RabbitMQ': { icon: SiRabbitmq, color: '#FF6600' },
  'Elasticsearch': { icon: SiElasticsearch, color: '#005571' },
  'Cassandra': { icon: SiApachecassandra, color: '#1287B1' },
  'ClickHouse': { icon: SiClickhouse, color: '#FFCC01' },
  'Spark': { icon: SiApachespark, color: '#E25A1C' },
  'Airflow': { icon: SiApacheairflow, color: '#017CEE' },
  'Prometheus': { icon: SiPrometheus, color: '#E6522C' },
  'Grafana': { icon: SiGrafana, color: '#F46800' },
  'Terraform': { icon: SiTerraform, color: '#844FBA' },
  'Ansible': { icon: SiAnsible, color: '#EE0000' },
  'OpenTelemetry': { icon: SiOpentelemetry, color: '#425CC7' },
  'C++': { icon: SiCplusplus, color: '#00599C' },
  'Kotlin': { icon: SiKotlin, color: '#7F52FF' },
  'Swift': { icon: SiSwift, color: '#F05138' },
  'SwiftUI': { icon: SiSwift, color: '#0071E3' },
  'Dart': { icon: SiDart, color: '#0175C2' },
  'Flutter': { icon: SiFlutter, color: '#02569B' },
  'React Native': { icon: SiReact, color: '#61DAFB' },
  'Android': { icon: SiAndroid, color: '#3DDC84' },
  'iOS': { icon: SiApple, color: '#ffffff' },
  'Apple': { icon: SiApple, color: '#ffffff' },
  'Expo': { icon: SiExpo, color: '#ffffff' },
  'Ionic': { icon: SiIonic, color: '#3880FF' },
  'Nuxt': { icon: SiNuxt, color: '#00DC82' },
  'Nuxt.js': { icon: SiNuxt, color: '#00DC82' },
  'Angular': { icon: SiAngular, color: '#DD0031' },
  'Astro': { icon: SiAstro, color: '#BC52EE' },
  'Remix': { icon: SiRemix, color: '#ffffff' },
  'Bootstrap': { icon: SiBootstrap, color: '#7952B3' },
  'jQuery': { icon: SiJquery, color: '#0769AD' },
  'TanStack Query': { icon: SiReactquery, color: '#FF4154' },
  'React Query': { icon: SiReactquery, color: '#FF4154' },
  'Fastify': { icon: SiFastify, color: '#ffffff' },
  'Spring Boot': { icon: SiSpringboot, color: '#6DB33F' },
  'Spring': { icon: SiSpringboot, color: '#6DB33F' },
  'C': { icon: SiC, color: '#A8B9CC' },
  '.NET': { icon: SiDotnet, color: '#512BD4' },
  'PHP': { icon: SiPhp, color: '#777BB4' },
  'Laravel': { icon: SiLaravel, color: '#FF2D20' },
  'Ruby': { icon: SiRuby, color: '#CC342D' },
  'Ruby on Rails': { icon: SiRubyonrails, color: '#CC0000' },
  'Elixir': { icon: SiElixir, color: '#4B275F' },
  'Phoenix': { icon: SiPhoenixframework, color: '#FD4F00' },
  'Flink': { icon: SiApacheflink, color: '#E6526F' },
  'Apache Flink': { icon: SiApacheflink, color: '#E6526F' },
  'Celery': { icon: SiCelery, color: '#37814A' },
  'MariaDB': { icon: SiMariadb, color: '#4EA8DE' },
  'Neo4j': { icon: SiNeo4J, color: '#008CC1' },
  'GitLab': { icon: SiGitlab, color: '#FC6D26' },
  // Icon Slugs for direct 1:1 database lookup
  'apachekafka': { icon: SiApachekafka, color: '#E05A47' },
  'kafka': { icon: SiApachekafka, color: '#E05A47' },
  'rabbitmq': { icon: SiRabbitmq, color: '#FF6600' },
  'mongodb': { icon: SiMongodb, color: '#47A248' },
  'postgresql': { icon: SiPostgresql, color: '#4169E1' },
  'redis': { icon: SiRedis, color: '#DC382D' },
  'docker': { icon: SiDocker, color: '#2496ED' },
  'kubernetes': { icon: SiKubernetes, color: '#326CE5' },
  'nextdotjs': { icon: SiNextdotjs, color: '#ffffff' },
  'nodedotjs': { icon: SiNodedotjs, color: '#339933' },
  'react': { icon: SiReact, color: '#61DAFB' },
  'flutter': { icon: SiFlutter, color: '#02569B' },
  'swift': { icon: SiSwift, color: '#F05138' },
  'kotlin': { icon: SiKotlin, color: '#7F52FF' },
  'dart': { icon: SiDart, color: '#0175C2' },
  'android': { icon: SiAndroid, color: '#3DDC84' },
  'apple': { icon: SiApple, color: '#ffffff' },
  'expo': { icon: SiExpo, color: '#ffffff' },
  'ionic': { icon: SiIonic, color: '#3880FF' },
  'typescript': { icon: SiTypescript, color: '#3178C6' },
  'tailwindcss': { icon: SiTailwindcss, color: '#06B6D4' },
  'drizzle': { icon: SiDrizzle, color: '#C5F74F' },
  'prisma': { icon: SiPrisma, color: '#5a67d8' },
  'git': { icon: SiGit, color: '#F05032' },
  'figma': { icon: SiFigma, color: '#F24E1E' },
  'google': { icon: SiGoogle, color: '#4285F4' },
  'openai': { icon: SiOpenai, color: '#10A37F' },
  'cloudinary': { icon: SiCloudinary, color: '#3448C5' },
  'pusher': { icon: SiPusher, color: '#300D4F' },
  'resend': { icon: SiResend, color: '#ffffff' },
  'zod': { icon: SiZod, color: '#3E67B1' },
  'clerk': { icon: SiClerk, color: '#6C47FF' },
  'jsonwebtokens': { icon: SiJsonwebtokens, color: '#ffffff' },
  'Recharts': { icon: LineChart, color: '#22D3EE' },
  'Better Auth': { icon: ShieldCheck, color: '#38BDF8' },
  'HeroUI': { icon: Sparkles, color: '#006FEE' },
  'Leaflet': { icon: SiLeaflet, color: '#199900' },
  'NextAuth': { icon: ShieldCheck, color: '#A855F7' },
  'REST APIs': { icon: Globe, color: '#A855F7' },
};

function normalizeKey(str: string): string {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const NORMALIZED_ICON_MAP: Record<string, { icon: React.ComponentType<{ size?: number; style?: React.CSSProperties; className?: string }>; color: string }> = {};

for (const [key, value] of Object.entries(ICON_MAP)) {
  const norm = normalizeKey(key);
  if (norm && !NORMALIZED_ICON_MAP[norm]) {
    NORMALIZED_ICON_MAP[norm] = value;
  }
}

// Explicit normalized aliases for fast O(1) matching
NORMALIZED_ICON_MAP['recharts'] = { icon: LineChart, color: '#22D3EE' };
NORMALIZED_ICON_MAP['verceledge'] = { icon: SiVercel, color: '#ffffff' };
NORMALIZED_ICON_MAP['vercel'] = { icon: SiVercel, color: '#ffffff' };
NORMALIZED_ICON_MAP['betterauth'] = { icon: ShieldCheck, color: '#38BDF8' };
NORMALIZED_ICON_MAP['heroui'] = { icon: Sparkles, color: '#006FEE' };
NORMALIZED_ICON_MAP['leaflet'] = { icon: SiLeaflet, color: '#199900' };
NORMALIZED_ICON_MAP['nextauth'] = { icon: ShieldCheck, color: '#A855F7' };
NORMALIZED_ICON_MAP['restapis'] = { icon: Globe, color: '#A855F7' };
NORMALIZED_ICON_MAP['socketio'] = { icon: SiSocketdotio, color: '#ffffff' };
NORMALIZED_ICON_MAP['socketdotio'] = { icon: SiSocketdotio, color: '#ffffff' };
NORMALIZED_ICON_MAP['cloudinary'] = { icon: SiCloudinary, color: '#3448C5' };
NORMALIZED_ICON_MAP['docker'] = { icon: SiDocker, color: '#2496ED' };
NORMALIZED_ICON_MAP['express'] = { icon: SiExpress, color: '#ffffff' };
NORMALIZED_ICON_MAP['mongodb'] = { icon: SiMongodb, color: '#47A248' };
NORMALIZED_ICON_MAP['nextjs'] = { icon: SiNextdotjs, color: '#ffffff' };
NORMALIZED_ICON_MAP['nodejs'] = { icon: SiNodedotjs, color: '#339933' };
NORMALIZED_ICON_MAP['prisma'] = { icon: SiPrisma, color: '#5a67d8' };
NORMALIZED_ICON_MAP['postgresql'] = { icon: SiPostgresql, color: '#4169E1' };
NORMALIZED_ICON_MAP['react'] = { icon: SiReact, color: '#61DAFB' };
NORMALIZED_ICON_MAP['react19'] = { icon: SiReact, color: '#61DAFB' };
NORMALIZED_ICON_MAP['reduxtoolkit'] = { icon: SiRedux, color: '#764ABC' };
NORMALIZED_ICON_MAP['stripe'] = { icon: SiStripe, color: '#635BFF' };
NORMALIZED_ICON_MAP['tailwindcss'] = { icon: SiTailwindcss, color: '#06B6D4' };
NORMALIZED_ICON_MAP['typescript'] = { icon: SiTypescript, color: '#3178C6' };

/**
 * High-performance local brand icon loader that uses reliable local SVGs.
 * Completely eliminates external 3rd-party CDN failures in crawler rendering.
 */
export const DynamicBrandIcon: React.FC<{
  size?: number;
  style?: React.CSSProperties;
  className?: string;
  techName?: string;
  iconSlug?: string;
}> = ({ size = 20, style, className, techName = '', iconSlug }) => {
  const normSlug = normalizeKey(iconSlug || '');
  const normName = normalizeKey(techName || '');

  const match = (normSlug && NORMALIZED_ICON_MAP[normSlug]) || (normName && NORMALIZED_ICON_MAP[normName]);
  if (match) {
    const Icon = match.icon;
    return <Icon size={size} style={{ color: match.color, ...style }} className={className} />;
  }

  return <Code2 size={size} style={style} className={className} />;
};

export function getIconForTech(name: string, iconSlug?: string) {
  if (!name && !iconSlug) return { icon: Code2, color: '#94a3b8' };

  const normSlug = normalizeKey(iconSlug || '');
  const normName = normalizeKey(name || '');

  // 1. Normalized match on iconSlug
  if (normSlug && NORMALIZED_ICON_MAP[normSlug]) {
    return NORMALIZED_ICON_MAP[normSlug];
  }

  // 2. Normalized match on name (handles UPPERCASE, lowercase, kebab-case, spaces)
  if (normName && NORMALIZED_ICON_MAP[normName]) {
    return NORMALIZED_ICON_MAP[normName];
  }

  const lower = (name || '').toLowerCase().trim();

  // 3. Keyword and alias matching
  if (lower.includes('vercel')) return NORMALIZED_ICON_MAP['vercel'];
  if (lower.includes('rechart') || lower.includes('chart')) return NORMALIZED_ICON_MAP['recharts'];
  if (lower.includes('better auth') || lower.includes('betterauth')) return NORMALIZED_ICON_MAP['betterauth'];
  if (lower.includes('heroui') || lower.includes('hero ui')) return NORMALIZED_ICON_MAP['heroui'];
  if (lower.includes('leaflet')) return NORMALIZED_ICON_MAP['leaflet'];
  if (lower.includes('nextauth')) return NORMALIZED_ICON_MAP['nextauth'];
  if (lower.includes('next')) return ICON_MAP['Next.js'];
  if (lower.includes('react native')) return ICON_MAP['React Native'];
  if (lower.includes('react')) return ICON_MAP['React'];
  if (lower.includes('typescript') || lower === 'ts') return ICON_MAP['TypeScript'];
  if (lower.includes('javascript') || lower === 'js') return ICON_MAP['JavaScript'];
  if (lower.includes('tailwind')) return ICON_MAP['Tailwind CSS'];
  if (lower.includes('postgres') || lower.includes('pg')) return ICON_MAP['PostgreSQL'];
  if (lower.includes('mongo')) return ICON_MAP['MongoDB'];
  if (lower.includes('nodemailer') || lower.includes('mailer') || lower.includes('smtp')) return ICON_MAP['Nodemailer'];
  if (lower.includes('node')) return ICON_MAP['Node.js'];
  if (lower.includes('express')) return ICON_MAP['Express'];
  if (lower.includes('prisma')) return ICON_MAP['Prisma'];
  if (lower.includes('drizzle')) return ICON_MAP['Drizzle'];
  if (lower.includes('docker')) return ICON_MAP['Docker'];
  if (lower.includes('k8s') || lower.includes('kubernetes')) return ICON_MAP['Kubernetes'];
  if (lower.includes('redis')) return ICON_MAP['Redis'];
  if (lower.includes('stripe')) return ICON_MAP['Stripe'];
  if (lower.includes('redux')) return ICON_MAP['Redux Toolkit'];
  if (lower.includes('framer')) return ICON_MAP['Framer Motion'];
  if (lower.includes('cloudinary')) return ICON_MAP['Cloudinary'];
  if (lower.includes('socket') || lower.includes('realtime')) return ICON_MAP['WebSocket'];
  if (lower.includes('google')) return ICON_MAP['Google OAuth'];
  if (lower.includes('github')) return ICON_MAP['GitHub'];
  if (lower.includes('jwt') || lower.includes('auth')) return ICON_MAP['JWT'];
  if (lower.includes('clerk')) return ICON_MAP['Clerk'];
  if (lower.includes('zod')) return ICON_MAP['Zod'];
  if (lower.includes('aws') || lower.includes('amazon')) return ICON_MAP['AWS'];
  if (lower.includes('firebase')) return ICON_MAP['Firebase'];
  if (lower.includes('bun')) return ICON_MAP['Bun'];
  if (lower.includes('vite')) return ICON_MAP['Vite'];
  if (lower.includes('turborepo') || lower.includes('turbo')) return ICON_MAP['Turborepo'];
  if (lower.includes('graphql') || lower.includes('gql')) return ICON_MAP['GraphQL'];
  if (lower.includes('python') || lower.includes('py')) return ICON_MAP['Python'];
  if (lower.includes('golang') || lower === 'go') return ICON_MAP['Go'];
  if (lower.includes('rust')) return ICON_MAP['Rust'];
  if (lower.includes('vue')) return ICON_MAP['Vue'];
  if (lower.includes('svelte')) return ICON_MAP['Svelte'];
  if (lower.includes('sass') || lower.includes('scss')) return ICON_MAP['Sass'];
  if (lower.includes('mysql')) return ICON_MAP['MySQL'];
  if (lower.includes('sqlite')) return ICON_MAP['SQLite'];
  if (lower.includes('nest')) return ICON_MAP['NestJS'];
  if (lower.includes('fastapi')) return ICON_MAP['FastAPI'];
  if (lower.includes('django')) return ICON_MAP['Django'];
  if (lower.includes('flask')) return ICON_MAP['Flask'];
  if (lower.includes('resend')) return ICON_MAP['Resend'];
  if (lower.includes('pusher')) return ICON_MAP['Pusher'];
  if (lower.includes('shadcn')) return ICON_MAP['Shadcn UI'];
  if (lower.includes('openai') || lower.includes('ai') || lower.includes('gemini') || lower.includes('llm')) return ICON_MAP['OpenAI'];
  if (lower.includes('vscode') || lower.includes('ide') || lower.includes('editor')) return ICON_MAP['VS Code & Antigravity IDE'];
  if (lower.includes('monitor') || lower.includes('workstation') || lower.includes('display')) return ICON_MAP['Dual Display Workstation'];
  if (lower.includes('git')) return ICON_MAP['Git'];
  if (lower.includes('linux')) return ICON_MAP['Linux'];
  if (lower.includes('kafka')) return ICON_MAP['Kafka'];
  if (lower.includes('rabbitmq') || lower.includes('rabbit')) return ICON_MAP['RabbitMQ'];
  if (lower.includes('elastic')) return ICON_MAP['Elasticsearch'];
  if (lower.includes('cassandra')) return ICON_MAP['Cassandra'];
  if (lower.includes('clickhouse')) return ICON_MAP['ClickHouse'];
  if (lower.includes('spark')) return ICON_MAP['Spark'];
  if (lower.includes('airflow')) return ICON_MAP['Airflow'];
  if (lower.includes('prometheus')) return ICON_MAP['Prometheus'];
  if (lower.includes('grafana')) return ICON_MAP['Grafana'];
  if (lower.includes('terraform')) return ICON_MAP['Terraform'];
  if (lower.includes('ansible')) return ICON_MAP['Ansible'];
  if (lower.includes('opentelemetry') || lower.includes('otel')) return ICON_MAP['OpenTelemetry'];
  if (lower.includes('c++') || lower.includes('cpp')) return ICON_MAP['C++'];
  if (lower.includes('kotlin')) return ICON_MAP['Kotlin'];
  if (lower.includes('swift')) return ICON_MAP['Swift'];
  if (lower.includes('dart')) return ICON_MAP['Dart'];
  if (lower.includes('flutter')) return ICON_MAP['Flutter'];
  if (lower.includes('android')) return ICON_MAP['Android'];
  if (lower.includes('ios') || lower.includes('apple')) return ICON_MAP['iOS'];
  if (lower.includes('expo')) return ICON_MAP['Expo'];
  if (lower.includes('ionic')) return ICON_MAP['Ionic'];
  if (lower.includes('nuxt')) return ICON_MAP['Nuxt'];
  if (lower.includes('angular')) return ICON_MAP['Angular'];
  if (lower.includes('astro')) return ICON_MAP['Astro'];
  if (lower.includes('remix')) return ICON_MAP['Remix'];
  if (lower.includes('bootstrap')) return ICON_MAP['Bootstrap'];
  if (lower.includes('jquery')) return ICON_MAP['jQuery'];
  if (lower.includes('tanstack') || lower.includes('react query')) return ICON_MAP['TanStack Query'];
  if (lower.includes('fastify')) return ICON_MAP['Fastify'];
  if (lower.includes('spring')) return ICON_MAP['Spring Boot'];
  if (lower.includes('dotnet') || lower.includes('.net')) return ICON_MAP['.NET'];
  if (lower.includes('php')) return ICON_MAP['PHP'];
  if (lower.includes('laravel')) return ICON_MAP['Laravel'];
  if (lower.includes('rails') || lower.includes('ruby')) return ICON_MAP['Ruby on Rails'];
  if (lower.includes('elixir')) return ICON_MAP['Elixir'];
  if (lower.includes('phoenix')) return ICON_MAP['Phoenix'];
  if (lower.includes('flink')) return ICON_MAP['Flink'];
  if (lower.includes('celery')) return ICON_MAP['Celery'];
  if (lower.includes('mariadb')) return ICON_MAP['MariaDB'];
  if (lower.includes('neo4j')) return ICON_MAP['Neo4j'];
  if (lower.includes('gitlab')) return ICON_MAP['GitLab'];
  if (lower.includes('db') || lower.includes('data')) return { icon: Database, color: '#38bdf8' };
  if (lower.includes('api') || lower.includes('server')) return { icon: Server, color: '#a855f7' };
  if (lower.includes('ui') || lower.includes('style') || lower.includes('css')) return { icon: Layers, color: '#006fee' };

  // 4. Fallback to clean local vector icon
  return {
    icon: Code2,
    color: '#38bdf8',
  };
}

function getHexBrightness(hex?: string | null): number | null {
  if (!hex || typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');
  let r: number;
  let g: number;
  let b: number;

  if (cleaned.length === 3) {
    r = parseInt(cleaned[0] + cleaned[0], 16);
    g = parseInt(cleaned[1] + cleaned[1], 16);
    b = parseInt(cleaned[2] + cleaned[2], 16);
  } else if (cleaned.length === 6) {
    r = parseInt(cleaned.slice(0, 2), 16);
    g = parseInt(cleaned.slice(2, 4), 16);
    b = parseInt(cleaned.slice(4, 6), 16);
  } else {
    return null;
  }

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Ensures brand icons remain clearly visible against dark #07090e surfaces.
 * Prevents near-black official brand hexes (e.g. Socket.io #010101, Express #000000)
 * stored in PostgreSQL from disappearing into the dark background.
 */
export function resolveReadableIconColor(
  brandColor?: string | null,
  fallbackColor: string = '#ffffff',
): string {
  const MIN_BRIGHTNESS = 0.22;
  const primaryBrightness = getHexBrightness(brandColor);
  if (brandColor && (primaryBrightness === null || primaryBrightness >= MIN_BRIGHTNESS)) {
    return brandColor;
  }

  const fallbackBrightness = getHexBrightness(fallbackColor);
  if (fallbackColor && (fallbackBrightness === null || fallbackBrightness >= MIN_BRIGHTNESS)) {
    return fallbackColor;
  }

  return '#ffffff';
}

export default function TechBadge({ name, iconSlug, brandColor, size = 'sm', className = '' }: TechBadgeProps) {
  const match = getIconForTech(name, iconSlug);
  const Icon = match.icon;
  const resolvedColor = resolveReadableIconColor(brandColor, match.color);
  const isSmall = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg bg-[#12141c]/90 hover:bg-[#181a24] border border-white/[0.09] hover:border-white/20 transition-all text-neutral-300 font-mono font-medium uppercase tracking-wider whitespace-nowrap shadow-sm ${
        isSmall ? 'px-2.5 py-1 text-[10px] sm:text-[11px]' : 'px-3 py-1.5 text-xs'
      } ${className}`}
    >
      <Icon 
        size={isSmall ? 12 : 14} 
        style={{ color: resolvedColor }}
        className="flex-shrink-0"
      />
      <span>{name}</span>
    </span>
  );
}
