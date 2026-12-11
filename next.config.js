/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sem telemetria externa e sem dependência de chave de IA: a geração é
  // determinística no servidor (ver src/lib/generator.ts).
};
module.exports = nextConfig;
