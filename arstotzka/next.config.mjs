/** @type {import('next').NextConfig} */
const nextConfig = {
  // pdfkit reads .afm font data files via fs.readFileSync from its own
  // node_modules folder. If Webpack bundles it, those data files are not
  // copied into the server bundle and PDF generation fails with ENOENT
  // (e.g. "Helvetica.afm not found"). Marking it as an external package
  // makes Next.js require() it from node_modules at runtime, preserving
  // its data file resolution.
  experimental: {
    serverComponentsExternalPackages: ['pdfkit']
  }
};

export default nextConfig;
