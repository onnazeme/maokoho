# 睡眠接觸補正（2026-09-05）

狀態：03/04 的 CE2 睡眠入口與 CE115/116 迴避流程已接通。普通騷擾後迴避、State43 気まずさ、State39 恨意都使用同一個共通 resolver，並各自選用 CE116 的通常／睡眠角色台詞。Charm、記憶消除與強制接觸仍屬 Phase 7/8；原選項保留顯示但不可選，未提前實作其外部系統。

## 共通資料與生命週期

- `ScheduleLocationSlot.sleeping` 是明確的日程欄位，不讀「眠っている」等顯示字串。此次逐項核對並接入正式台詞角色 03/04，其他角色的睡眠資料尚未逐項補齊，不能據此聲稱 44 人都已完成。
- `game/sleeping.ts` 統一解析日程、其他系統的 `activity.sleeping` 指定、`awakeUntilScheduleRefresh`。角色目錄只放台詞與日程事實，不含睡眠 resolver。
- 普通拒絕與單純 charm 接受不解除睡眠。CE2 cmd199–201 對主人公シモベ解除 State31，使用共通喚醒覆寫，地圖再進入／時段再判定時清除。來源：CE59 cmd4–29、194–246；CE151–153；Map029 E11、030 E9、032 E9、033 E11、034 E9 的地圖設定頁對 State31 重新賦值。ハーレム本身在網頁版尚無完整的可點擊睡眠住客 UI，此分支目前由測試資料驗證。
- S74 `起こした後` 不是解除睡眠、更不是當日不再睡覺。CE2 cmd0 OFF，cmd9/93 ON；新版位於 interaction runtime `wokenDuringContact`，離開互動後丟棄。其後續用途位於 CE87–114 的睡眠強制接觸段（7002/7003/7004），本次不提前實作。
- 舊網頁版 `mait.awakenedFromSleep` 已移除。schema14→15 清除這個錯誤日旗標，保留其他存檔欄位並初始化共通喚醒覆寫。schema15→16 新增 State43 對應的 `relationship.awkwardWithProtagonist`；舊網頁存檔因從未獨立保存 State43，安全初始化為 OFF。

## 來源與分支

命令範圍為 `data/CommonEvents.json` 各 `list` 的零起算索引。舊檔只讀。

| 入口與條件 | 原版順序／效果 | 新版 |
| --- | --- | --- |
| Map102 E2 P0 cmd53–64 | V58=0/6 時為 Actor03 加 State31；21–06 睡眠 | 03 schedule 的 21–24、00–06 明確 sleeping=true |
| Map105 E7 P0 cmd67–77 | V58=0 時為 Actor04 加 State31；00–06 睡眠 | 04 schedule 的 00–06 明確 sleeping=true |
| CE2 cmd2–22；State31+State10，選喚醒 | S74 ON → V13=2 → CE16 → CE59 → 先檢查 State15 → CE66 | 動値+2、15分鐘，只付一次；先套用跨時段效果才檢查 charm；CE59 的接觸取消待離開候選保留 |
| CE66 cmd406–447/522–526；不是 charm/主人公シモベ | 好感-4，喚醒拒絕；CE2 cmd31 只有道歉／charm／條件式強制分支 | 普通拒絕後只開放道歉，charm 保留不可選；不添加普通「離開」捷徑 |
| CE2 cmd33–42 → CE66 S48 ON | 再取道歉後台詞，S48 OFF，退出；不再付時間或-4 | `apologized` 頁，表情0、退出探索、仍睡眠 |
| CE66 cmd218–301；charm OR 主人公シモベ | S17 OFF；CE2 cmd186–205 睡眠分支不呼叫 CE9，也不再付 CE59；シモベ解除 State31 | 專用喚醒接受台詞（表情5）直接進共通指令選單；不拼接普通招呼 |
| CE2 cmd86–110；State31+未相識 | 未知姓名睡眠頁；喚醒只設 S74，不在此處付喚醒成本 | 保持同一事件，進入睡眠專用的初次搭話 prompt |
| CE12 cmd48–78、126–158 | 再顯示 Zzz → 五種「話しかける」→ CE16選項性格值 → CE59一次 → 住宅/睡眠接受率0 → CE17 | 五種均拒絕、不相識；不使用普通「ナンパする」標籤 |
| CE17 cmd663–672；State12 OFF+住宅/睡眠 | 好感-3，若睡眠再-7 | 睡眠首拒絕-10；住宅非睡眠-3；不新增持久拒絕旗標 |
| CE17 cmd6–8、434–438；State12 ON+S18 OFF | 即使在住宅/睡眠，先走「過去已拒絕」分支，好感-1 | 不把「過去拒絕」誤接成「這次食い下がる」台詞；穩定 node 防止狀態更新後台詞跳換 |
| CE12 cmd160–219 → CE17 cmd8–14 | 食い下がる動値+1、無額外回合；睡眠接受率0；第二次拒絕好感-10；住宅/睡眠清除暫時 State12 | 再拒絕後結束，仍不相識／睡眠 |

### CE115／116 迴避

| 原版狀態／入口 | 共通處理 | 結果 |
| --- | --- | --- |
| State15，無 State39/43 | 三種道歉：土下座（動+3、冷-5、基礎50）、誠心（冷-3、基礎40）、輕率（冷-1、基礎20）；再依性癖、睡眠-30、好感/2、當前主人公性格、口調群組修正 | 成功耗時1回合並解除 State15；失敗耗時1回合，依最終成功率扣好感0/-2/-4 |
| State15 + State43 | State43 優先；保留悲傷，其餘不適用心情清回通常。四種接近方式依角色偏好、主人公當前性格、關係主類型、CE22氣氛與心情計算；睡眠-20 | 成功／失敗都耗時2回合；成功解除 State15/43，失敗保留 |
| State15 + State39（無 State43） | 角色顯示恐懼／憤怒專用台詞，好感-1；睡眠另先扣好感-3 | 強制／記憶消除等待 Phase8/7，離開不耗時且保留狀態 |

CE115 先按 State43、再 State39 決定原因；睡眠喚醒仍先執行 CE2 的動+2與1回合成本，之後才進入上述流程。CE22 計算時，睡眠中的目標依原版不計入現場氣氛。

## 角色台詞來源

| Dialogue context | マイト | キース |
| --- | --- | --- |
| sleep.refused | CE66 cmd443–447；作者已編輯末句「出てってよ！」，保留 | CE66 cmd522–526 |
| sleep.apologized | CE66 cmd36–39，V81→男の子 | CE66 cmd80–84 |
| sleep.accepted | CE66 cmd245/249 | CE66 cmd284/300–301 |
| rejectedHomeOrSleep | CE17 cmd703–705，CE57 cmd34→CE65 cmd103–105：Actor03 Class3 的 V80=あなた | CE17 cmd769–770，僅為19字限制換行，不改詞 |
| repeatedRejectedHomeOrSleep（本次食い下がる） | CE17 cmd43 | CE17 cmd78–79 |
| avoiding.harassment.awake / sleeping | CE116 cmd37–39 / 258–262 | CE116 cmd88–91 / 330–335 |
| avoiding.awkward.awake / sleeping | CE116 cmd533–535 / 735–738 | CE116 cmd575–578 / 783–789 |
| avoiding.resentment.awake / sleeping | CE116 cmd977–981 / 1215–1220 | CE116 cmd1039–1041 / 1284–1287 |

共通 sleep.accepted 使用 `characterId + ContactDialogue + sleep.accepted` 可寫回來源；所有喚醒選項位於共通 `contactApproaches.ts`。事件與會話的文字登錄共用 source metadata，不另設角色白名單。

## 靜態驗證與尚未完成

- 依作者要求，本次不操作 app-in 預覽、不載入測試存檔，也不執行實際遊玩測試。
- TypeScript app/node 型別檢查通過；共通事件的所有 CE116 通常／睡眠頁與 CE115 結果頁已納入對話行數／字數結構檢查。
- 角色原文保存於各自 `ContactDialogue.avoiding`；CE115 共通旁白與結果保存於 `CommonContactDialogue`。兩者都用正式 source metadata 登錄至開發文字編輯器，選項統一保存於 `contactApproaches.ts`。
- 尚未完成的只限 Phase7 記憶消除／Charm 與 Phase8 強制接觸所需的外部流程；本次沒有以臨時替代結果冒充原版分支。
