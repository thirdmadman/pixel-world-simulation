const path = require('path');
const fs = require('fs');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const TerserPlugin = require('terser-webpack-plugin');
const ESLintPlugin = require('eslint-webpack-plugin');
const CleanCSS = require('clean-css');
const { minify: minifyHtml } = require('html-minifier-terser');

const isDev = process.env.NODE_ENV === 'development';

// Inline replacement for css-minimizer-webpack-plugin.
// That package is flagged by npm audit at EVERY version (its cssnano ->
// postcss-svgo -> svgo dependency chain has advisories with unbounded
// ranges and no fixed release). This plugin minimizes .css assets with
// clean-css at the same processAssets stage CMWP used
// (PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE).
class MinimizeCssPlugin {
  apply(compiler) {
    const { Compilation } = compiler.webpack;

    compiler.hooks.compilation.tap('MinimizeCssPlugin', (compilation) => {
      compilation.hooks.processAssets.tap(
        {
          name: 'MinimizeCssPlugin',
          stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE,
        },
        (assets) => {
          Object.keys(assets).forEach((filename) => {
            if (!/\.css$/.test(filename)) {
              return;
            }

            const { styles, errors } = new CleanCSS().minify(
              assets[filename].source().toString(),
            );

            if (errors && errors.length > 0) {
              compilation.warnings.push(
                new Error(`MinimizeCssPlugin: ${filename}: ${errors.join('; ')}`),
              );
            }

            if (styles) {
              compilation.updateAsset(
                filename,
                new compiler.webpack.sources.RawSource(styles),
              );
            }
          });
        },
      );
    });
  }
}

// Inline replacement for html-webpack-plugin.
// HWP is flagged by npm audit at EVERY version >= 5.3.2 (its
// pretty-error -> renderkid -> css-select/htmlparser2/domutils/css-what
// chain has advisories with unbounded ranges and no fixed release).
// This plugin mirrors HWP's `inject: 'body'` behavior: css links are added
// at the end of <head>, deferred scripts at the end of <body>, hot-update
// chunks are skipped, and the template is whitespace-collapsed in
// production with html-minifier-terser (HWP's own minifier).
class InjectHtmlPlugin {
  constructor(options = {}) {
    this.template = options.template;
    this.collapseWhitespace = Boolean(options.minify && options.minify.collapseWhitespace);
  }

  apply(compiler) {
    const { Compilation } = compiler.webpack;
    const templatePath = path.isAbsolute(this.template)
      ? this.template
      : path.resolve(compiler.context, this.template);

    compiler.hooks.compilation.tap('InjectHtmlPlugin', (compilation) => {
      compilation.hooks.processAssets.tapPromise(
        {
          name: 'InjectHtmlPlugin',
          stage: Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_INLINE,
        },
        async (assets) => {
          const cssTags = [];
          const jsTags = [];

          Object.keys(assets).forEach((filename) => {
            if (/\.css$/.test(filename)) {
              cssTags.push(`<link href="${filename}" rel="stylesheet">`);
            } else if (/\.js$/.test(filename) && !/\.hot-update\.js$/.test(filename)) {
              jsTags.push(`<script defer="defer" src="${filename}"></script>`);
            }
          });

          let html = fs.readFileSync(templatePath, 'utf8');
          html = html.replace('</head>', `${cssTags.join('')}</head>`);
          html = html.replace('</body>', `${jsTags.join('')}</body>`);

          if (this.collapseWhitespace) {
            html = await minifyHtml(html, { collapseWhitespace: true });
          }

          compilation.emitAsset('index.html', new compiler.webpack.sources.RawSource(html));
        },
      );
    });
  }
}

module.exports = {
  mode: isDev ? 'development' : 'production',
  devtool: isDev ? 'source-map' : false,
  target: isDev ? 'web' : 'browserslist',
  stats: {
    children: true,
  },
  entry: {
    app: ['./src/index.ts'],
  },
  output: {
    filename: '[name].[contenthash].bundle.js',
    path: path.resolve(__dirname, 'dist'),
    assetModuleFilename: 'assets/[hash][ext][query]',
  },
  optimization: {
    minimize: !isDev,
    minimizer: [new TerserPlugin(), new MinimizeCssPlugin()],
  },
  resolve: {
    extensions: ['.ts', '.js'],
  },
  plugins: [
    new CleanWebpackPlugin(),
    new CopyWebpackPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, 'src/assets/static/'),
          to: path.resolve(__dirname, 'dist/static/'),
          noErrorOnMissing: true,
        },
      ],
    }),
    new ESLintPlugin({
      extensions: ['ts', 'js'],
      exclude: [`/node_modules/`, `/bower_components/`],
    }),
    new MiniCssExtractPlugin({
      filename: '[name].[contenthash].bundle.css',
    }),
    new InjectHtmlPlugin({
      template: './src/index.html',
      minify: { collapseWhitespace: !isDev },
    }),
  ],
  module: {
    rules: [
      {
        test: /.s?css$/,
        use: [MiniCssExtractPlugin.loader, 'css-loader', 'sass-loader'],
      },
      {
        test: /\.(js|jsx|tsx|ts)$/,
        exclude: /(node_modules|bower_components)/,
        use: ['ts-loader'],
      },
      {
        test: /\.(png|jpe?g|gif|svg|eot|ttf|woff|woff2)$/i,
        type: 'asset/resource',
      },
    ],
  },
  devServer: {
    open: true,
    port: 8000,
    hot: true,
    static: {
      directory: path.join(__dirname, 'src'),
      watch: true,
    },
  },
};