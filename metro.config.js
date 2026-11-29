// Configuration Metro du projet.
// Objectif : sur le web uniquement, remplacer @react-native-community/datetimepicker
// (qui n'a pas d'implémentation web) par un substitut basé sur <input type="date">.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
// Une copie de publication peut réutiliser les dépendances par jonction Windows.
// Seul le dossier des bibliothèques est partagé, jamais les sources de l'autre copie.
const fs = require('fs');
const dependances = fs.realpathSync(path.resolve(__dirname, 'node_modules'));
if (dependances !== path.resolve(__dirname, 'node_modules')) {
  config.watchFolders = [...new Set([...config.watchFolders, dependances])];
  config.resolver.nodeModulesPaths = [dependances, ...config.resolver.nodeModulesPaths];
}

const DATETIMEPICKER_SHIM = path.resolve(__dirname, 'src/shims/datetimepicker.web.tsx');
const DATETIMEPICKER_MODULE = '@react-native-community/datetimepicker';

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === DATETIMEPICKER_MODULE) {
    return { type: 'sourceFile', filePath: DATETIMEPICKER_SHIM };
  }
  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
