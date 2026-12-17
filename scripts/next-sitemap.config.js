/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://www.hansglz.com',
  outDir: process.env.BLOG_STATIC === '1' ? 'out' : 'public',
  generateRobotsTxt: true,
  autoLastmod: true,
  generateIndexSitemap: true,
  changefreq: 'daily',
  priority: 1,
  additionalPaths: async () =>
    ['ventus', 'at-r1', 'generic', 'splitter'].map(name => ({
      loc: `/gr86/${name}`,
      changefreq: 'monthly',
      priority: 0.8,
    })),
  exclude: ['/photography/*'],
}
