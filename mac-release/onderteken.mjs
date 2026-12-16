import {pathToFileURL} from 'node:url';

const [app, signerModule, keychain] = process.argv.slice(2);
if (!app || !signerModule || !keychain || process.argv.length !== 5) {
  throw new Error('Gebruik: node onderteken.mjs APP SIGNER_MODULE SLEUTELHANGER');
}
const {sign} = await import(pathToFileURL(signerModule).href);
await sign({
  app,
  keychain,
  identity: 'Developer ID Application: Petrus Blom (62RVUU42HD)',
  platform: 'darwin',
  type: 'distribution',
  version: '45.2.3',
});
