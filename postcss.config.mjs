// Tailwind CSS v4 在 webpack 模式下通过 PostCSS 插件编译（扫描源码生成 utilities）。
// next.config.ts 里的 @tailwindcss/turbopack 仅对 Turbopack 生效，webpack 构建需走此配置。
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
