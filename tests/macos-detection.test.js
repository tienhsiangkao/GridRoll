// Mac client names are added next to the Windows ones; Windows paths behave as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import {isGgProcess,classifyPokerUtility} from '../src/poker-workspace.js';
import {isBrowserWindow,isKnownPokerClientWindow,isCoinPokerContainerWindow} from '../src/window-classifier.js';

const mac={
  ggCn:'/Users/me/Library/Application Support/com.nsuslab.ncf.launcher.live.mbp/Loader/GG扑克.app/Contents/MacOS/GGnet',
  gg:'/Users/me/Library/Application Support/com.nsuslab.ncf.launcher.live.ggpcom/Loader/GGPoker.app/Contents/MacOS/GGnet',
  ggLauncher:'/Applications/GGPoker.app/Contents/MacOS/GGPCOM',
  coinGame:'/Applications/CoinPoker.app/Contents/Resources/unity-resources-arm64/CoinPoker Game.app/Contents/MacOS/CoinPoker',
  coinLobby:'/Applications/CoinPoker.app/Contents/MacOS/CoinPoker',
  chrome:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  safari:'/Applications/Safari.app/Contents/MacOS/Safari'
};
const win=(path,title='')=>({path,getTitle:()=>title});

test('GG tables are recognised by the GGnet bundle executable on macOS',()=>{
  assert.equal(isGgProcess(win(mac.ggCn)),true);assert.equal(isGgProcess(win(mac.gg)),true);
  assert.equal(isGgProcess(win(mac.ggLauncher)),false,'the launcher hosts no tables');
  assert.equal(isGgProcess(win('/usr/local/bin/GGnet')),false,'only inside an app bundle');
  assert.equal(isKnownPokerClientWindow(win(mac.ggCn)),true);
  assert.equal(classifyPokerUtility(win(mac.ggCn,'Bankroll Challenge Information')),'challenge');
});

test('Windows executable detection is unchanged',()=>{
  for(const path of ['C:\\GG\\GGnet.exe','C:/GG/GGPoker.exe','C:/N8/Natural8.exe'])assert.equal(isGgProcess(win(path)),true,path);
  assert.equal(isGgProcess(win('C:/GG/GGnet')),false);
  assert.equal(isKnownPokerClientWindow(win('C:\\Games\\coinpoker.exe')),true);
  assert.equal(isBrowserWindow(win('C:\\Program Files\\Google\\Chrome\\chrome.exe')),true);
});

test('Mac browsers are browsers, even with a poker-looking title',()=>{
  assert.equal(isBrowserWindow(win(mac.chrome,'Rush & Cash - $0.10 / $0.25')),true);
  assert.equal(isBrowserWindow(win(mac.safari)),true);
  assert.equal(isBrowserWindow(win(mac.ggCn,'Rush & Cash - $0.10 / $0.25')),false);
});

test('CoinPoker on macOS: the Unity game window is the table container, the Electron lobby is not',()=>{
  assert.equal(isKnownPokerClientWindow(win(mac.coinGame)),true);
  assert.equal(isCoinPokerContainerWindow(win(mac.coinGame,'CoinPoker')),true);
  assert.equal(isCoinPokerContainerWindow(win(mac.coinLobby,'CoinPoker')),false);
  assert.equal(isCoinPokerContainerWindow(win(mac.coinGame,'CoinPoker Lobby')),false);
});
