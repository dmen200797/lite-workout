/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fieldPatch, fieldText, formatClock, formatKg, formatKm, parseClock, parseKg, parseKm, pressKey } from './input.ts';

test('kg dùng dấu phẩy thập phân, ô trống là null', () => {
  assert.equal(parseKg('72,5'), 72.5);
  assert.equal(parseKg('40'), 40);
  assert.equal(parseKg('−20'), -20);
  assert.equal(parseKg(''), null);
});

test('kg hiển thị bằng dấu phẩy, số âm dùng dấu trừ', () => {
  assert.equal(formatKg(72.5), '72,5');
  assert.equal(formatKg(-20), '−20');
  assert.equal(formatKg(null), '');
});

test('thời gian cardio gõ liền, hai số cuối là giây', () => {
  assert.equal(parseClock('2530'), 1530);
  assert.equal(parseClock('530'), 330);
  assert.equal(parseClock('45'), 45);
  assert.equal(parseClock('10000'), 6000);
  assert.equal(parseClock(''), null);
  assert.equal(formatClock(1530), '25:30');
  assert.equal(formatClock(45), '0:45');
});

test('quãng đường nhập km một chữ số thập phân, lưu mét', () => {
  assert.equal(parseKm('3,5'), 3500);
  assert.equal(parseKm('12'), 12000);
  assert.equal(parseKm(''), null);
  assert.equal(formatKm(3500), '3,5');
  assert.equal(formatKm(2000), '2,0');
});

test('phím số: ô vừa chọn thì gõ đè, sau đó gõ nối', () => {
  assert.equal(pressKey('60', '7', { field: 'kg', fresh: true }), '7');
  assert.equal(pressKey('7', '2', { field: 'kg', fresh: false }), '72');
  assert.equal(pressKey('72', 'del', { field: 'kg', fresh: false }), '7');
});

test('dấu phẩy chỉ có ở kg và km, mỗi ô một lần', () => {
  assert.equal(pressKey('72', ',', { field: 'kg', fresh: false }), '72,');
  assert.equal(pressKey('72,5', ',', { field: 'kg', fresh: false }), '72,5');
  assert.equal(pressKey('8', ',', { field: 'reps', fresh: false }), '8');
  assert.equal(pressKey('3', ',', { field: 'km', fresh: false }), '3,');
  assert.equal(pressKey('3,5', '1', { field: 'km', fresh: false }), '3,5');
});

test('giới hạn độ dài: 5 ký tự, không tính dấu trừ', () => {
  assert.equal(pressKey('102,5', '0', { field: 'kg', fresh: false }), '102,5');
  assert.equal(pressKey('99999', '9', { field: 'reps', fresh: false }), '99999');
  assert.equal(pressKey('−102', ',', { field: 'kg', fresh: false }), '−102,');
  assert.equal(pressKey('253', '00', { field: 'clock', fresh: false }), '25300');
});

test('phím ± đổi dấu kg, không bị gõ đè', () => {
  assert.equal(pressKey('20', '±', { field: 'kg', fresh: true }), '−20');
  assert.equal(pressKey('−20', '±', { field: 'kg', fresh: false }), '20');
  assert.equal(pressKey('', '±', { field: 'kg', fresh: true }), '−');
});

test('nút tăng giảm: kg 2,5, lần và giây 1, thời gian cardio 1 phút, km 0,5', () => {
  const kg = { field: 'kg', fresh: true } as const;
  assert.equal(pressKey('70', 'up', kg), '72,5');
  assert.equal(pressKey('', 'up', kg), '2,5');
  assert.equal(pressKey('8', 'down', { field: 'reps', fresh: true }), '7');
  assert.equal(pressKey('60', 'up', { field: 'sec', fresh: true }), '61');
  assert.equal(pressKey('2530', 'up', { field: 'clock', fresh: true }), '2630');
  assert.equal(pressKey('3,5', 'down', { field: 'km', fresh: true }), '3,0');
});

test('nút giảm không xuống dưới 0, trừ kg bài trọng lượng cơ thể', () => {
  assert.equal(pressKey('0', 'down', { field: 'reps', fresh: true }), '0');
  assert.equal(pressKey('1,25', 'down', { field: 'kg', fresh: true }), '0');
  assert.equal(pressKey('0', 'down', { field: 'kg', fresh: true, allowNegative: true }), '−2,5');
});

test('chuỗi dở dang chưa thành số thì coi như ô trống', () => {
  assert.equal(parseKg('−'), null);
  assert.equal(parseKg(','), null);
  assert.equal(parseKg('72,'), 72);
  assert.equal(parseKm(','), null);
});

test('chuỗi để sửa một ô lấy từ giá trị đã lưu, và lưu ngược lại đúng cột', () => {
  const set = { weightKg: 72.5, reps: 8, durationSec: 1530, distanceM: 3500 };
  assert.equal(fieldText('kg', set), '72,5');
  assert.equal(fieldText('clock', set), '2530');
  assert.equal(fieldText('km', set), '3,5');
  assert.equal(fieldText('reps', { ...set, reps: null }), '');
  assert.deepEqual(fieldPatch('clock', '2530'), { durationSec: 1530 });
  assert.deepEqual(fieldPatch('sec', '45'), { durationSec: 45 });
  assert.deepEqual(fieldPatch('reps', ''), { reps: null });
  assert.deepEqual(fieldPatch('km', '3,5'), { distanceM: 3500 });
  assert.deepEqual(fieldPatch('kg', '−'), { weightKg: null });
});
