/* Makes the iPhone or Android project from the web app: node scripts/setup.mjs ios|android */
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const app = join(dirname(fileURLToPath(import.meta.url)), '..'), what = process.argv[2];
if (!['ios', 'android'].includes(what)) throw new Error('say ios or android');
const run = (...a) => execFileSync(process.execPath, a, { cwd: app, stdio: 'inherit' }), cap = (...a) => run('node_modules/@capacitor/cli/bin/capacitor', ...a);
run('scripts/web.mjs');
if (!existsSync(join(app, what))) cap('add', what);
cap('sync', what);

if (what === 'ios') {
  const f = join(app, 'ios/App/App/Info.plist'); let s = await readFile(f, 'utf8');
  const add = (k, v) => { if (!s.includes(`<key>${k}</key>`)) s = s.replace(/<\/dict>\s*<\/plist>\s*$/, `\t<key>${k}</key>\n\t${v}\n</dict>\n</plist>\n`); };
  const text = t => `<string>${t}</string>`;
  add('NSLocationWhenInUseUsageDescription', text('Your location shows where you are on the map and guides you turn by turn.'));
  add('NSLocationAlwaysAndWhenInUseUsageDescription', text('Directions keep going when you open another app or lock the phone during a drive.'));
  add('NSMicrophoneUsageDescription', text('The microphone is used when you say an address or a command.'));
  add('NSSpeechRecognitionUsageDescription', text('What you say is turned into an address or a command.'));
  add('NSMotionUsageDescription', text('Motion sensors make turns and stops show up right away.'));
  add('UIBackgroundModes', '<array><string>location</string><string>audio</string></array>');
  add('ITSAppUsesNonExemptEncryption', '<false/>');
  await writeFile(f, s);
  const set = join(app, 'ios/App/App/Assets.xcassets/AppIcon.appiconset');
  await rm(set, { recursive: true, force: true }); await mkdir(set, { recursive: true });
  await cp(join(app, 'icon/icon-1024.png'), join(set, 'icon.png'));
  await writeFile(join(set, 'Contents.json'), JSON.stringify({ images: [{ filename: 'icon.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }], info: { author: 'xcode', version: 1 } }));
} else {
  const res = join(app, 'android/app/src/main/res');
  for (const d of await readdir(res)) if (d.startsWith('mipmap-') && d !== 'mipmap-anydpi-v26') for (const n of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) if (existsSync(join(res, d, n))) await cp(join(app, 'icon', n === 'ic_launcher_foreground.png' ? 'icon-front.png' : 'icon-432.png'), join(res, d, n));
  await writeFile(join(res, 'values/ic_launcher_background.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1B1916</color>\n</resources>\n');
  await cp(join(app, 'icon/ic_drive.xml'), join(res, 'drawable/ic_drive.xml'));
  await writeFile(join(res, 'values/driving.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="capacitor_background_geolocation_notification_channel_name">Driving directions</string>\n    <string name="capacitor_background_geolocation_notification_icon">drawable/ic_drive</string>\n</resources>\n');
  /* The toolkit loads an emoji font from Google Play Services when it starts. While that link is open, Android closes the app
     whenever Play Services restarts to update itself, also in the middle of a drive. The page has its own emoji, so leave it out. */
  const f = join(app, 'android/app/src/main/AndroidManifest.xml'); let s = await readFile(f, 'utf8');
  if (!s.includes('EmojiCompatInitializer')) {
    if (!s.includes('xmlns:tools')) s = s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ');
    s = s.replace(/<\/application>/, `    <provider android:name="androidx.startup.InitializationProvider" android:authorities="\${applicationId}.androidx-startup" android:exported="false" tools:node="merge">
            <meta-data android:name="androidx.emoji2.text.EmojiCompatInitializer" tools:node="remove" />
        </provider>
    </application>`);
    if (!s.includes('EmojiCompatInitializer')) throw new Error('the Android manifest looks different now');
    await writeFile(f, s);
  }
}
/* a plain dark opening screen instead of the toolkit's logo */
async function dark(d) { for (const e of await readdir(d, { withFileTypes: true })) if (e.isDirectory()) await dark(join(d, e.name)); else if (/^splash.*\.png$/.test(e.name)) await cp(join(app, 'icon/dark.png'), join(d, e.name)); }
await dark(join(app, what === 'ios' ? 'ios/App/App/Assets.xcassets' : 'android/app/src/main/res'));
console.log(what, 'project ready');
