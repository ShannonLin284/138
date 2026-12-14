// Saved game progress, wherever it lives.
//
//   Signed in -> saved on the 138 server, so it follows the player anywhere.
//   Guest     -> saved in this browser's localStorage.
//
// Games only ever call progress.list / get / save and never need to care which.
// When a guest logs in, their device saves move up into the account.
import { ServerUnavailableError, api } from '../api/client.js';
import { isSignedIn, onSessionChange } from '../profile/session.js';
import { deviceSaves } from './device-saves.js';

const newerSave = (a, b) => (a.updatedAt >= b.updatedAt ? a : b);
const mergeRules = new Map(); // gameId -> (a, b) => the save to keep

/** Lets a game decide which save wins when the device and account disagree. */
export function setMergeRule(gameId, pickWinner) {
  mergeRules.set(gameId, pickWinner);
}

let syncing = Promise.resolve();

/** Moves this device's saves into the signed-in account, game by game. */
async function moveDeviceSavesToAccount() {
  for (const gameId of deviceSaves.gameIds()) {
    const local = deviceSaves.list(gameId);
    if (!local.length) continue;
    const { saves: remote } = await api.listSaves(gameId);
    const remoteBySlot = new Map(remote.map((save) => [save.slot, save]));
    const pickWinner = mergeRules.get(gameId) ?? newerSave;

    for (const save of local) {
      const existing = remoteBySlot.get(save.slot);
      if (!existing || pickWinner(save, existing) === save) await api.putSave(gameId, save.slot, save.data);
      deviceSaves.remove(gameId, save.slot);
    }
  }
}

onSessionChange((session) => {
  if (session.status !== 'signed-in') return;
  syncing = moveDeviceSavesToAccount().catch((error) => {
    // Nothing is lost: whatever didn't upload stays on the device for next time.
    console.warn('Could not move device saves into the account yet', error);
  });
});

export const progress = {
  /** 'account' or 'device': where new saves will go. */
  where: () => (isSignedIn() ? 'account' : 'device'),

  /** All saves for a game: [{ slot, data, updatedAt }]. */
  async list(gameId) {
    if (!isSignedIn()) return deviceSaves.list(gameId);
    await syncing;
    const { saves } = await api.listSaves(gameId);
    return saves;
  },

  /** One save's data, or null. */
  async get(gameId, slot) {
    if (!isSignedIn()) return deviceSaves.get(gameId, slot)?.data ?? null;
    await syncing;
    const saves = await this.list(gameId);
    return saves.find((save) => save.slot === slot)?.data ?? null;
  },

  /**
   * Saves data and says where it went. If the server can't be reached it is
   * kept on the device and moves to the account next time the player is online.
   * @returns {Promise<'account' | 'device'>}
   */
  async save(gameId, slot, data) {
    if (isSignedIn()) {
      try {
        await api.putSave(gameId, slot, data);
        return 'account';
      } catch (error) {
        if (!(error instanceof ServerUnavailableError)) throw error;
      }
    }
    deviceSaves.put(gameId, slot, data);
    return 'device';
  },
};
