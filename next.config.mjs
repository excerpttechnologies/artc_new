/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: false },
      { source: "/about.html", destination: "/about", permanent: false },
      { source: "/product-design", destination: "/product", permanent: false },
      { source: "/product-design.html", destination: "/product", permanent: false },
      { source: "/rapid-prototype", destination: "/Rapid", permanent: false },
      { source: "/rapid-prototype.html", destination: "/Rapid", permanent: false },
      { source: "/mould-design", destination: "/mould", permanent: false },
      { source: "/mould-design.html", destination: "/mould", permanent: false },
      { source: "/mould-manufacturing", destination: "/mmanu", permanent: false },
      { source: "/mould-manufacturing.html", destination: "/mmanu", permanent: false },
      { source: "/mould-testing", destination: "/mtq", permanent: false },
      { source: "/mould-testing.html", destination: "/mtq", permanent: false },
      { source: "/mass-production", destination: "/mp", permanent: false },
      { source: "/mass-production.html", destination: "/mp", permanent: false },
      { source: "/gallery", destination: "/Gallry", permanent: false },
      { source: "/gallery.html", destination: "/Gallry", permanent: false },
      { source: "/products.html", destination: "/products", permanent: false },
      { source: "/clients", destination: "/Client", permanent: false },
      { source: "/clients.html", destination: "/Client", permanent: false },
      { source: "/contact.html", destination: "/Contact", permanent: false },
      { source: "/infrastructure", destination: "/inf", permanent: false },
      { source: "/infrastructure.html", destination: "/inf", permanent: false },
      { source: "/certificates.html", destination: "/certificates", permanent: false },
      { source: "/values", destination: "/about1", permanent: false },
      { source: "/values.html", destination: "/about1", permanent: false },
    ];
  },
};

export default nextConfig;
