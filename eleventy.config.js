import esbuild from "esbuild";
import markdownIt from "markdown-it";

const pathPrefix = process.env.PATH_PREFIX || "/sjj-portfolio-site/";
const md = markdownIt({ html: false, breaks: false });

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/images");
  eleventyConfig.addPassthroughCopy("src/admin/config.yml");

  // Full block markdown (for multi-paragraph descriptions)
  eleventyConfig.addFilter("md", (content = "") => {
    return md.render(String(content));
  });

  // Inline-only markdown (renders *italics* as <em>italics</em> without outer <p>)
  eleventyConfig.addFilter("mdInline", (content = "") => {
    return md.renderInline(String(content));
  });

  eleventyConfig.on("eleventy.before", async () => {
    await esbuild.build({
      entryPoints: ["src/ts/main.ts"],
      bundle: true,
      format: "esm",
      outfile: "_site/js/main.js",
    });
  });

  eleventyConfig.on("eleventy.before", async () => {
    await esbuild.build({
      entryPoints: ["src/admin/cms.js"],
      bundle: true,
      format: "esm",
      outfile: "_site/admin/cms.js",
    });
  });

  return {
    pathPrefix,
    dir: {
      input: "src",
      output: "_site",
    },
  };
}