import path from 'node:path';
import { fileURLToPath } from 'node:url';

import webpack from 'webpack';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SOLO local usa archivo
const isCI = process.env.CI === 'true';

let env = {};

if (!isCI) {
  const result = dotenv.config({ path: '.env.local' });
  env = result.parsed || {};
} else {
  env = process.env; // CI injecta variables
}

const envKeys = Object.keys(env).reduce((acc, key) => {
  acc[`process.env.${key}`] = JSON.stringify(env[key] || '');
  return acc;
}, {});

export default {
  entry: './src/frontend/main.ts',

  output: {
    path: path.resolve(__dirname, 'public/dist'),
    filename: 'bundle.js',
    publicPath: '/dist/',
    clean: true,
  },

  resolve: {
    extensions: ['.ts', '.js'],
  },

  module: {
    rules: [
      {
        test: /\.ts$/,
        exclude: /node_modules/,
        use: {
          loader: 'swc-loader',
          options: {
            jsc: {
              parser: {
                syntax: 'typescript',
              },
              target: 'esnext',
            },
            module: {
              type: 'es6',
            },
          },
        },
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },

  plugins: [new webpack.DefinePlugin(envKeys)],

  devtool: false,
};
