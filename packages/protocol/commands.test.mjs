import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCommand} from './commands.mjs';
const cases=[
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true
      }
    },
    true
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "pass"
      }
    },
    true
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "attack",
        "unitId": "u1",
        "targetId": "u2"
      }
    },
    true
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "pressure",
        "cardId": "p1"
      }
    },
    true
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "position",
        "unitId": "u1",
        "position": "defense"
      }
    },
    true
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true
      },
      "actor": 1
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": -1,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 1.2,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true,
        "dice": 6
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": 6
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "hidden",
        "ascend": true
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "attack",
        "unitId": "u1",
        "damage": 10000
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "position",
        "unitId": "u1",
        "position": "hidden"
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "toString"
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "draw",
        "cardId": "chosen"
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "equip",
        "cardId": ""
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "c1",
        "position": "attack"
      }
    },
    false
  ],
  [
    {
      "protocol": 2,
      "matchId": "match_1",
      "commandId": "request_1",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true
      }
    },
    false
  ],
  [
    {
      "protocol": 1,
      "matchId": "match_1",
      "commandId": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
      "expectedVersion": 0,
      "action": {
        "kind": "deploy",
        "cardId": "instance_1",
        "position": "attack",
        "ascend": true
      }
    },
    false
  ],
  [
    null,
    false
  ]
];
for(const [i,[input,valid]] of cases.entries())test('command contract '+i,()=>valid?assert.deepEqual(parseCommand(input),input):assert.throws(()=>parseCommand(input),/INVALID_COMMAND/));
