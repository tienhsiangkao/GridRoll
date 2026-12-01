// Settings folder per platform: Windows keeps the prototype folder, macOS uses
// its own folder and imports the prototype's settings.json once.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {productionUserData,LEGACY_FOLDER,MAC_FOLDER} from '../src/user-data.js';

function appData(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gridroll-userdata-'));
  fs.mkdirSync(path.join(dir,LEGACY_FOLDER));
  fs.writeFileSync(path.join(dir,LEGACY_FOLDER,'settings.json'),'{"turnRecognition":{"enabled":true}}');
  return dir;
}

test('Windows keeps using the prototype folder and copies nothing',()=>{
  const dir=appData();
  assert.equal(productionUserData({platform:'win32',appData:dir}),path.join(dir,LEGACY_FOLDER));
  assert.equal(fs.existsSync(path.join(dir,MAC_FOLDER)),false);
});

test('macOS uses its own folder and imports the prototype settings once, leaving the original untouched',()=>{
  const dir=appData(),legacy=path.join(dir,LEGACY_FOLDER,'settings.json');
  const own=productionUserData({platform:'darwin',appData:dir});
  assert.equal(own,path.join(dir,MAC_FOLDER));
  assert.equal(fs.readFileSync(path.join(own,'settings.json'),'utf8'),fs.readFileSync(legacy,'utf8'));
  fs.writeFileSync(path.join(own,'settings.json'),'{"tableLayout":{}}');
  productionUserData({platform:'darwin',appData:dir});
  assert.equal(fs.readFileSync(path.join(own,'settings.json'),'utf8'),'{"tableLayout":{}}','a later start never overwrites GridRoll settings');
  assert.equal(fs.readFileSync(legacy,'utf8'),'{"turnRecognition":{"enabled":true}}');
});

test('macOS starts clean when there is no prototype to import from',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gridroll-userdata-'));
  assert.equal(productionUserData({platform:'darwin',appData:dir}),path.join(dir,MAC_FOLDER));
  assert.equal(fs.existsSync(path.join(dir,MAC_FOLDER,'settings.json')),false);
});
