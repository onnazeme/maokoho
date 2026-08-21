import type { CharacterScheduleDefinition } from "../../game/schedule";
import { maitSchedule } from "./03/schedule";
import { keithSchedule } from "./04/schedule";
import { kiyaSchedule } from "./05/schedule";
import { yoanSchedule } from "./06/schedule";
import { zenelSchedule } from "./07/schedule";
import { niinaSchedule } from "./08/schedule";
import { meiSchedule } from "./09/schedule";
import { airiSchedule } from "./10/schedule";
import { zabethSchedule } from "./11/schedule";
import { chrisSchedule } from "./12/schedule";
import { luneSchedule } from "./13/schedule";
import { tenoSchedule } from "./14/schedule";
import { ugaSchedule } from "./15/schedule";
import { funtSchedule } from "./16/schedule";
import { millSchedule } from "./17/schedule";
import { miraSchedule } from "./18/schedule";
import { reiloSchedule } from "./19/schedule";
import { marlSchedule } from "./20/schedule";
import { rylanSchedule } from "./21/schedule";
import { ethanSchedule } from "./22/schedule";
import { danSchedule } from "./23/schedule";
import { ioSchedule } from "./24/schedule";
import { giovanniSchedule } from "./25/schedule";
import { rettaSchedule } from "./26/schedule";
import { alvaSchedule } from "./27/schedule";
import { oscarSchedule } from "./28/schedule";
import { pienSchedule } from "./29/schedule";
import { asukaSchedule } from "./31/schedule";
import { charlieSchedule } from "./32/schedule";
import { gantaSchedule } from "./33/schedule";
import { zekeSchedule } from "./34/schedule";
import { fonSchedule } from "./35/schedule";
import { haiyaSchedule } from "./36/schedule";
import { yuaSchedule } from "./37/schedule";
import { rochoSchedule } from "./39/schedule";
import { mumuSchedule } from "./41/schedule";
import { cocoSchedule } from "./42/schedule";
import { xueSchedule } from "./43/schedule";
import { jaoSchedule } from "./44/schedule";
import { rozySchedule } from "./45/schedule";
import { gadisSchedule } from "./46/schedule";
import { wattSchedule } from "./30/schedule";
import { suanSchedule } from "./38/schedule";
import { didiSchedule } from "./40/schedule";

export const characterScheduleDefinitions: Readonly<Record<string, CharacterScheduleDefinition>> =
  Object.freeze({
    "03": maitSchedule,
    "04": keithSchedule,
    "05": kiyaSchedule,
    "06": yoanSchedule,
    "07": zenelSchedule,
    "08": niinaSchedule,
    "09": meiSchedule,
    "10": airiSchedule,
    "11": zabethSchedule,
    "12": chrisSchedule,
    "13": luneSchedule,
    "14": tenoSchedule,
    "15": ugaSchedule,
    "16": funtSchedule,
    "17": millSchedule,
    "18": miraSchedule,
    "19": reiloSchedule,
    "20": marlSchedule,
    "21": rylanSchedule,
    "22": ethanSchedule,
    "23": danSchedule,
    "24": ioSchedule,
    "25": giovanniSchedule,
    "26": rettaSchedule,
    "27": alvaSchedule,
    "28": oscarSchedule,
    "29": pienSchedule,
    "31": asukaSchedule,
    "32": charlieSchedule,
    "33": gantaSchedule,
    "34": zekeSchedule,
    "35": fonSchedule,
    "36": haiyaSchedule,
    "37": yuaSchedule,
    "39": rochoSchedule,
    "41": mumuSchedule,
    "42": cocoSchedule,
    "43": xueSchedule,
    "44": jaoSchedule,
    "45": rozySchedule,
    "46": gadisSchedule,
    "30": wattSchedule,
    "38": suanSchedule,
    "40": didiSchedule,
  });

for (const [characterId, schedule] of Object.entries(characterScheduleDefinitions)) {
  if (schedule.characterId !== characterId) {
    throw new Error(`角色日程 registry 的鍵 ${characterId} 與內容 ID 不一致。`);
  }
}
