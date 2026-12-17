/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://www.hansglz.com',
  outDir: process.env.BLOG_STATIC === '1' ? 'out' : 'public',
  generateRobotsTxt: true,
  autoLastmod: true,
  generateIndexSitemap: true,
  changefreq: 'daily',
  priority: 1,
  exclude: ['/photography/*'],
}
