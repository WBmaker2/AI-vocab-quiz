import test from "node:test";
import assert from "node:assert/strict";
import {
  assignMarbleToken,
  buildMarblePlayersForGame,
  createDefaultMarblePlayers,
  isMarbleSetupReady,
  resizeMarblePlayers,
  updateMarblePlayerName,
} from "./marbleSetup.js";

test("기본 참가자는 2명이며 말은 아직 고르지 않은 상태다", () => {
  const players = createDefaultMarblePlayers(3);
  assert.equal(players.length, 3);
  assert.deepEqual(
    players.map((player) => [player.id, player.name, player.tokenId]),
    [
      ["p1", "", ""],
      ["p2", "", ""],
      ["p3", "", ""],
    ],
  );
  assert.equal(isMarbleSetupReady(players), false);
});

test("인원을 줄이면 뒤 학생을 제거하고 늘리면 빈 자리를 추가한다", () => {
  let players = createDefaultMarblePlayers(4);
  players = assignMarbleToken(players, 0, "fox");
  players = assignMarbleToken(players, 3, "bear");
  players = updateMarblePlayerName(players, 0, "민지");

  const reduced = resizeMarblePlayers(players, 2);
  assert.equal(reduced.length, 2);
  assert.equal(reduced[0].name, "민지");
  assert.equal(reduced[0].tokenId, "fox");
  assert.equal(reduced[1].tokenId, "");

  const expanded = resizeMarblePlayers(reduced, 3);
  assert.equal(expanded.length, 3);
  assert.equal(expanded[2].id, "p3");
  assert.equal(expanded[2].tokenId, "");
  assert.equal(expanded[0].name, "민지");
});

test("이미 다른 학생이 고른 말은 다시 고를 수 없다", () => {
  let players = createDefaultMarblePlayers(2);
  players = assignMarbleToken(players, 0, "fox");
  const blocked = assignMarbleToken(players, 1, "fox");
  assert.deepEqual(blocked, players);

  players = assignMarbleToken(players, 1, "panda");
  assert.equal(players[1].tokenId, "panda");
  assert.equal(isMarbleSetupReady(players), true);

  const swapped = assignMarbleToken(players, 0, "panda");
  assert.deepEqual(swapped, players);
});

test("이름 입력 중에는 띄어쓰기를 이어 쓸 수 있고 시작할 때 앞뒤 공백을 정리한다", () => {
  let players = createDefaultMarblePlayers(2);
  players = updateMarblePlayerName(players, 0, "  김  민지  ");
  assert.equal(players[0].name, "김 민지 ");
  assert.equal(buildMarblePlayersForGame(players)[0].name, "김 민지");

  players = assignMarbleToken(players, 0, "fox");
  players = assignMarbleToken(players, 1, "panda");
  assert.equal(buildMarblePlayersForGame(players)[0].name, "김 민지");

  players = updateMarblePlayerName(players, 0, "가나다라마바사아자차카타파하");
  assert.equal(players[0].name.length, 12);
});

test("모든 학생이 서로 다른 말을 골라야 시작할 수 있고 이름이 비면 기본 이름을 쓴다", () => {
  let players = createDefaultMarblePlayers(2);
  players = assignMarbleToken(players, 0, "fox");
  assert.equal(isMarbleSetupReady(players), false);

  players = assignMarbleToken(players, 1, "panda");
  assert.equal(isMarbleSetupReady(players), true);

  const gamePlayers = buildMarblePlayersForGame(players);
  assert.deepEqual(
    gamePlayers.map((player) => [player.id, player.name, player.tokenId]),
    [
      ["p1", "학생 1", "fox"],
      ["p2", "학생 2", "panda"],
    ],
  );

  players = updateMarblePlayerName(players, 1, "  지우 ");
  assert.equal(buildMarblePlayersForGame(players)[1].name, "지우");

  const invalidToken = assignMarbleToken(players, 1, "없는말");
  assert.deepEqual(invalidToken, players);
  assert.equal(
    isMarbleSetupReady([
      { id: "p1", name: "", tokenId: "fox" },
      { id: "p2", name: "", tokenId: "fox" },
    ]),
    false,
  );
  assert.equal(
    isMarbleSetupReady([
      { id: "p1", name: "", tokenId: "fox" },
      { id: "p2", name: "", tokenId: "없는말" },
    ]),
    false,
  );
});

test("잘못된 인원은 2~4명 범위로 맞춘다", () => {
  assert.equal(createDefaultMarblePlayers(1).length, 2);
  assert.equal(createDefaultMarblePlayers(5).length, 4);
  assert.equal(resizeMarblePlayers(createDefaultMarblePlayers(2), 9).length, 4);
});
