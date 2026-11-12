import test from 'node:test';
import assert from 'node:assert/strict';
import {ADMIN_PATH,ADMIN_KEY_PATH,routeView} from '../src/routes.js';

test('secret path opens admin while old path is not found',()=>{
  assert.equal(routeView(ADMIN_PATH),'admin');
  assert.equal(routeView('/admin'),'notFound');
  assert.equal(routeView('/admin/'),'notFound');
  assert.equal(routeView('/wz-ops-7d91c4a8e2f64b3a'),'notFound');
});

test('independent long paths open dashboard and key settings',()=>{
  assert.match(ADMIN_PATH,/^\/wz-[a-f0-9]{64}$/);
  assert.match(ADMIN_KEY_PATH,/^\/wz-[a-f0-9]{64}$/);
  assert.notEqual(ADMIN_PATH,ADMIN_KEY_PATH);
  assert.equal(routeView(ADMIN_KEY_PATH),'adminKeySettings');
  assert.equal(routeView('/admin-key-settings'),'notFound');
  assert.equal(routeView(ADMIN_KEY_PATH+'-wrong'),'notFound');
});

test('store paths still open the storefront',()=>{
  assert.equal(routeView('/'),'home');
  assert.equal(routeView('/shop'),'home');
});
