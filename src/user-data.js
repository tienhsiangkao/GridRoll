// Where GridRoll keeps settings, journals and Chromium data.
//
// Windows: the prototype's folder (poker-rng-overlays), kept across the
// product rename so existing preferences carry over.
//
// macOS: GridRoll's own folder. The prototype (Poker RNG) is still in use on
// the Mac and reads the old folder; GridRoll rewrites settings.json in its
// own format, which would drop settings the prototype needs. On first start
// the prototype's settings.json is copied in once, so preferences carry over
// without the two apps sharing a file.
import nodeFs from 'node:fs';
import path from 'node:path';

export const LEGACY_FOLDER = 'poker-rng-overlays';
export const MAC_FOLDER = 'GridRoll';

export function productionUserData({ platform = process.platform, appData, fs = nodeFs, log = () => {} }) {
  const legacy = path.join(appData, LEGACY_FOLDER);
  if (platform !== 'darwin') return legacy;
  const own = path.join(appData, MAC_FOLDER);
  const target = path.join(own, 'settings.json'), source = path.join(legacy, 'settings.json');
  try {
    if (!fs.existsSync(target) && fs.existsSync(source)) {
      fs.mkdirSync(own, { recursive: true });
      fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
      log(`[settings] Imported ${source} into ${own}`);
    }
  } catch (error) {
    log(`[settings] Could not import ${source}: ${error.message}`);
  }
  return own;
}
