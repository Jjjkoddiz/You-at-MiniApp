const HtmlWebpackPlugin = require("html-webpack-plugin");
const HtmlWebpackPartialsPlugin = require("html-webpack-partials-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const CssMinimizerPlugin = require("css-minimizer-webpack-plugin");

const webpack = require("webpack");
const path = require("path");

module.exports = {
  entry: {
    index: "./src/index.js",
    page: "./src/page.jsx",
  },
  output: {
    filename: "[name].js",
    path: path.resolve(__dirname, "docs"),
    // clean: true
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/i,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
          options: {
            presets: ["@babel/preset-env", "@babel/preset-react"],
          },
        },
      },
      {
        test: /\.css$/,
        exclude: /node_modules/,
        use: [MiniCssExtractPlugin.loader, "css-loader", "postcss-loader"],
      },
      {
        test: /\.html$/i,
        loader: "html-loader",
      },
      {
        test: /\.(png|jpg|jpeg|gif|svg|webp)$/i,
        type: "asset/resource",
        generator: {
          filename: "images/[hash][ext][query]",
        },
      },
      {
        test: /\.(ttf|otf|woff|woff2)$/i,
        type: "asset/resource",
        generator: {
          filename: "fonts/[hash][ext][query]",
        },
      },
    ],
  },
  plugins: [
    new MiniCssExtractPlugin(),

    // Landing page
    new HtmlWebpackPlugin({
      hash: true,
      scriptLoading: "blocking",
      template: "./src/index.html",
      filename: "./index.html",
      chunks: ["index"],
    }),

    new HtmlWebpackPlugin({
      hash: true,
      scriptLoading: "blocking",
      template: "./src/internship.html",
      filename: "./internship.html",
      chunks: ["index"],
    }),

    // Internal pages
    new HtmlWebpackPlugin({
      hash: true,
      scriptLoading: "blocking",
      template: "./src/pages/page.html",
      filename: "./pages/page.html",
      chunks: ["page"],
    }),

    // Partials
    new HtmlWebpackPartialsPlugin([
      {
        path: path.join(__dirname, "./src/partials/analytics.html"),
        location: "analytics",
        template_filename: "*",
        priority: "replace",
      },
    ]),
  ],
  optimization: {
    minimizer: [new CssMinimizerPlugin()],
  },
  resolve: {
    fallback: {
      stream: require.resolve("stream-browserify"),
    },
  },
};
