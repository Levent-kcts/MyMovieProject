/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prisma ve şifreleme aracını sıkıştırmadan, özgür bırakıyoruz:
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
};

export default nextConfig;