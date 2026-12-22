import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { IsoCanvas, type IsoCanvasHandle } from './engine/IsoCanvas';
import { preloadGameAssets } from './engine/spriteLoader';
import {
  ACADEMY_LESSONS,
  ANIMAL_BY_ID,
  ATELIER_ROLES,
  AVATAR_OUTFITS,
  BUILDING_BY_ID,
  BUILDING_SKINS,
  CROP_BY_ID,
  DAILY_REWARDS,
  DECORATION_BY_ID,
  MASTERIES,
  MATERIAL_BY_ID,
  MEAL_BY_ID,
  POTIONS,
  SHOP_EXTRAS,
  SPEED_CONFIG,
  TREE_BY_ID,
  WORLD_LOCATIONS,
  getEffectiveTreeHarvestSec,
  getTodayStr,
} from './game/catalog';
import {
  addBuildingMaterial,
  addStat,
  applyLootDropToState,
  buildHammerStep,
  canPlaceAt,
  claimFarmerChapter,
  claimQuestReward,
  cloneState,
  collectBuildingIncome,
  craftRecipeInState,
  evaluateQuests,
  expandTerritory,
  finishBuildingWithBucks,
  grantXp,
  hasConstructedBuilding,
  interactWithEntity,
  makeDrop,
  maybeDropCollection,
  maybeDropMaterial,
  tickWorldTimers,
  turnInCollection,
  type SimEventBus,
} from './game/engine';
import { buildNpcNeighbors } from './game/neighbors';
import { QUEST_BY_ID } from './game/quests';
import type {
  ActionQueueItem,
  AvatarAppearance,
  AvatarGender,
  FloatingText,
  LocationId,
  LootDrop,
  NeighborProfile,
  PlacementMode,
  RanchState,
  ToolMode,
  WorldEntity,
} from './game/types';
import { createLocationEntities, createStarterRanch, genId, generateTrainCrates } from './game/worldGen';
import {
  claimCloudInboxGifts,
  clearLocalSave,
  cloudSignInEmail,
  ensureCloudUser,
  fetchFriendRanch,
  loadCloudRanch,
  loadLocalSave,
  saveCloudRanch,
  saveLocalSave,
  sendFriendInboxAction,
} from './firebase/cloudSync';
import { isCloudConfigured } from './firebase/config';

import { BuildingContextMenu, QuickSeedBar, RadialHoldMenu } from './components/EntityContextMenu';
import { LeftSidebar } from './components/LeftSidebar';
import { NeighborBar } from './components/NeighborBar';
import { RightSidebar } from './components/RightSidebar';
import { SplashScreen } from './components/SplashScreen';
import { ToastLayer, type ToastMessage } from './components/ToastLayer';
import { TopHud } from './components/TopHud';
import { VisitingBanner } from './components/VisitingBanner';

import { AcademyModal } from './components/modals/AcademyModal';
import { AtelierModal } from './components/modals/AtelierModal';
import { BuildingStyleModal } from './components/modals/BuildingStyleModal';
import { CharacterCreatorModal } from './components/modals/CharacterCreatorModal';
import { ConstructionModal } from './components/modals/ConstructionModal';
import { createDefaultAvatar } from './game/avatarCatalog';
import { DailyBonusModal } from './components/modals/DailyBonusModal';
import { FarmerPathModal } from './components/modals/FarmerPathModal';
import { InviteNeighborModal } from './components/modals/InviteNeighborModal';
import { LocationMapModal } from './components/modals/LocationMapModal';
import { MashaDialogModal } from './components/modals/MashaDialogModal';
import { MarketModal } from './components/modals/MarketModal';
import { MasteryModal } from './components/modals/MasteryModal';
import { RanchHubModal } from './components/modals/RanchHubModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { StorageCollectionsModal } from './components/modals/StorageCollectionsModal';
import { TradingQuarterModal } from './components/modals/TradingQuarterModal';
import { TrainModal } from './components/modals/TrainModal';
import { WorkshopModal } from './components/modals/WorkshopModal';

import { GreenhouseModal } from './components/modals/buildings/GreenhouseModal';
import { LandOfficeModal } from './components/modals/buildings/LandOfficeModal';
import { PostOfficeModal } from './components/modals/buildings/PostOfficeModal';
import { RangerLodgeModal } from './components/modals/buildings/RangerLodgeModal';
import { SantaHouseModal } from './components/modals/buildings/SantaHouseModal';
import { ShedModal } from './components/modals/buildings/ShedModal';
import { SheepFarmModal } from './components/modals/buildings/SheepFarmModal';
import { SheriffModal } from './components/modals/buildings/SheriffModal';
import { ZooShopModal } from './components/modals/buildings/ZooShopModal';

import { FishingModal } from './components/minigames/FishingModal';
import { PokerModal } from './components/minigames/PokerModal';
import { ShootingGalleryModal } from './components/minigames/ShootingGalleryModal';

type ActiveModal =
  | null
  | { type: 'market'; tab?: string }
  | { type: 'storage'; tab?: string }
  | { type: 'construction'; entityId: string }
  | { type: 'farmerPath' }
  | { type: 'mastery' }
  | { type: 'trading' }
  | { type: 'train' }
  | { type: 'daily' }
  | { type: 'settings' }
  | { type: 'invite' }
  | { type: 'poker' }
  | { type: 'shooting' }
  | { type: 'fishing' }
  | { type: 'quest'; questId: string }
  | { type: 'predatorWarn'; entityId: string; extraEnergy: number; predatorName: string }
  | { type: 'levelUp'; level: number }
  | { type: 'workshop'; buildingId: string }
  | { type: 'ranchHub' }
  | { type: 'atelier' }
  | { type: 'academy' }
  | { type: 'buildingStyle'; entityId: string }
  | { type: 'characterCreator' }
  | { type: 'locationMap' }
  | { type: 'postOffice' }
  | { type: 'landOffice'; initialTab?: 'expand' | 'locations' }
  | { type: 'sheriff' }
  | { type: 'zooShop' }
  | { type: 'sheepFarm' }
  | { type: 'greenhouse' }
  | { type: 'shed'; title?: string }
  | { type: 'rangerLodge' }
  | { type: 'santaHouse' };

export function App() {
  const canvasRef = useRef<IsoCanvasHandle | null>(null);
  const [assetsReady, setAssetsReady] = useState(false);
  const [entered, setEntered] = useState(false);

  const initialLocal = useMemo(() => loadLocalSave(), []);
  const [ranch, setRanch] = useState<RanchState | null>(initialLocal);
  const [now, setNow] = useState(Date.now());

  const [toolMode, setToolMode] = useState<ToolMode>('cursor');
  const [placement, setPlacement] = useState<PlacementMode | null>(null);
  const [modal, setModal] = useState<ActiveModal>(null);
  const [splashCreator, setSplashCreator] = useState<{ name: string; gender: AvatarGender } | null>(null);

  // v4 Action Queue, Building Context Menu, Hold Radial Menu & Quick Seed Bar
  const [actionQueue, setActionQueue] = useState<ActionQueueItem[]>([]);
  const [activeProgress, setActiveProgress] = useState<{ entityId: string; progress: number; label: string } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ entityId: string; x: number; y: number } | null>(null);
  const [radialMenu, setRadialMenu] = useState<{ x: number; y: number } | null>(null);
  const [quickSeedPlotId, setQuickSeedPlotId] = useState<string | null>(null);

  const [lootDrops, setLootDrops] = useState<LootDrop[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const npcNeighbors = useMemo(() => buildNpcNeighbors(), []);
  const [friendProfiles, setFriendProfiles] = useState<NeighborProfile[]>([]);
  const [visitingUid, setVisitingUid] = useState<string | null>(null);

  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState(
    isCloudConfigured ? 'Подключение к Firebase...' : 'Локальное сохранение (облако Firebase готово к подключению)'
  );

  const allNeighbors = useMemo(() => [...npcNeighbors, ...friendProfiles], [npcNeighbors, friendProfiles]);
  const visitingNeighbor = useMemo(
    () => (visitingUid ? allNeighbors.find((n) => n.uid === visitingUid) ?? null : null),
    [allNeighbors, visitingUid]
  );

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = genId('t');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const busRef = useRef<SimEventBus>({
    onLoot: () => {},
    onFloat: () => {},
    onSound: () => {},
    onToast: () => {},
    onLevelUp: () => {},
  });

  busRef.current = {
    onLoot: (drops) => setLootDrops((prev) => [...prev, ...drops]),
    onFloat: (ft) => {
      setFloatingTexts((prev) => [...prev, ft]);
      window.setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((f) => f.id !== ft.id));
      }, 1700);
    },
    onSound: (s) => soundEngine.play(s),
    onToast: pushToast,
    onLevelUp: (level) => setModal({ type: 'levelUp', level }),
  };

  // Preload AI sprites & portraits once
  useEffect(() => {
    preloadGameAssets().then(() => setAssetsReady(true));
  }, []);

  // Init Firebase Cloud Auth & check ?neighbor=<uid> URL param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const inviteUid = params.get('neighbor');

    if (!isCloudConfigured) {
      if (inviteUid && ranch && !ranch.friendUids.includes(inviteUid)) {
        pushToast('Ссылка соседа сохранена! Для онлайна подключите Firebase.', 'info');
      }
      return;
    }

    ensureCloudUser().then(async (user) => {
      if (!user) {
        setCloudStatus('Работаем локально (облако недоступно)');
        return;
      }
      setCloudUserEmail(user.email ?? null);
      setCloudStatus(`Подключено к Firebase (${user.email ?? 'гостевой аккаунт'})`);

      const cloudSave = await loadCloudRanch(user.uid);
      if (cloudSave && (!initialLocal || cloudSave.updatedAt > initialLocal.updatedAt)) {
        setRanch(cloudSave);
        saveLocalSave(cloudSave);
      }

      const inboxGifts = await claimCloudInboxGifts(user.uid);
      if (inboxGifts.length > 0) {
        setRanch((prev) => {
          if (!prev) return prev;
          const next = cloneState(prev);
          next.pendingGifts.push(...inboxGifts);
          return next;
        });
        pushToast(`Получено подарков от друзей: ${inboxGifts.length}!`, 'gold');
      }

      if (inviteUid && inviteUid !== user.uid) {
        const friend = await fetchFriendRanch(inviteUid);
        if (friend) {
          setFriendProfiles((prev) => (prev.some((f) => f.uid === friend.uid) ? prev : [...prev, friend]));
          setRanch((prev) => {
            if (!prev || prev.friendUids.includes(friend.uid)) return prev;
            const next = cloneState(prev);
            next.friendUids.push(friend.uid);
            return next;
          });
          pushToast(`Новый сосед добавлен: ${friend.name}!`, 'green');
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load friend profiles whenever friendUids changes
  useEffect(() => {
    if (!isCloudConfigured || !ranch) return;
    for (const fuid of ranch.friendUids) {
      if (friendProfiles.some((f) => f.uid === fuid)) continue;
      fetchFriendRanch(fuid).then((prof) => {
        if (prof) setFriendProfiles((prev) => (prev.some((f) => f.uid === prof.uid) ? prev : [...prev, prof]));
      });
    }
  }, [ranch, friendProfiles]);

  // Keep sound settings synced
  useEffect(() => {
    if (ranch) {
      soundEngine.setSettings(ranch.sound.musicVol, ranch.sound.sfxVol, ranch.sound.muted);
    }
  }, [ranch?.sound.musicVol, ranch?.sound.sfxVol, ranch?.sound.muted]);

  // Debounced auto-save (localStorage + Firebase cloud)
  useEffect(() => {
    if (!ranch) return;
    saveLocalSave(ranch);
    if (!isCloudConfigured) return;
    const t = window.setTimeout(() => {
      saveCloudRanch(ranch);
    }, 3000);
    return () => clearTimeout(t);
  }, [ranch]);

  // World timer loop (1s tick for energy regen, growth, withering, train return)
  useEffect(() => {
    const id = window.setInterval(() => {
      const ts = Date.now();
      setNow(ts);
      setRanch((prev) => {
        if (!prev) return prev;
        const copy = cloneState(prev);
        const changed = tickWorldTimers(copy, ts);
        return changed ? copy : prev;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const mutateRanch = useCallback((fn: (s: RanchState, bus: SimEventBus) => void) => {
    setRanch((prev) => {
      if (!prev) return prev;
      const next = cloneState(prev);
      next.updatedAt = Date.now();
      fn(next, busRef.current);
      return next;
    });
  }, []);

  // Save key bumped to v2 so old non-original test saves don't clash!
  const handleStartNew = (name: string, gender: AvatarGender, customAvatar?: AvatarAppearance) => {
    soundEngine.unlock();
    soundEngine.play('levelUp');
    const uid = `ranch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const starter = createStarterRanch(uid, name, gender);
    starter.avatar = customAvatar ?? createDefaultAvatar(gender);
    setRanch(starter);
    saveLocalSave(starter);
    setSplashCreator(null);
    setEntered(true);
    pushToast(`Добро пожаловать на Дикий Запад, ${starter.rancherName}!`, 'gold');
  };

  const handleContinue = () => {
    soundEngine.unlock();
    soundEngine.play('click');
    setEntered(true);
  };

  const handleCollectLoot = useCallback(
    (dropId: string) => {
      setLootDrops((prev) => {
        const drop = prev.find((d) => d.id === dropId);
        if (!drop) return prev;
        soundEngine.play(drop.kind === 'coin' ? 'coin' : 'xp');
        setRanch((r) => {
          if (!r) return r;
          const next = cloneState(r);
          applyLootDropToState(next, drop, busRef.current);
          return next;
        });
        return prev.filter((d) => d.id !== dropId);
      });
    },
    []
  );

  // Visiting a neighbor & helping!
  const handleNeighborHelp = (entity: WorldEntity) => {
    if (!ranch || !visitingNeighbor) return;
    const today = getTodayStr();
    const rec = ranch.neighborHelpToday[visitingNeighbor.uid];
    const left = rec && rec.date === today ? rec.actionsLeft : 5;
    if (left <= 0) {
      pushToast(`На сегодня помощь для ${visitingNeighbor.name} закончена! Загляни завтра!`, 'info');
      return;
    }
    mutateRanch((s, bus) => {
      const prevRec = s.neighborHelpToday[visitingNeighbor.uid];
      const rem = prevRec && prevRec.date === today ? prevRec.actionsLeft : 5;
      s.neighborHelpToday[visitingNeighbor.uid] = {
        date: today,
        actionsLeft: rem - 1,
        gifted: prevRec?.date === today ? prevRec.gifted : false,
      };
      s.resources.reputation += 1;
      addStat(s, 'neighborHelps', 1);
      const drops: LootDrop[] = [
        makeDrop(entity.x + 0.5, entity.y + 0.5, 'coin', 45),
        makeDrop(entity.x + 0.5, entity.y + 0.5, 'xp', 12),
      ];
      if (Math.random() < 0.45) drops.push(makeDrop(entity.x + 0.5, entity.y + 0.5, 'energy', 1));
      const col = maybeDropCollection(s, entity.x + 0.5, entity.y + 0.5, 'mail', 0.4);
      if (col) drops.push(col);
      bus.onLoot(drops);
      bus.onSound('harvest');
      bus.onToast(`Помощь оказана (${rem - 1}/5)! +45 монет, +1 репутация!`, 'green');
      evaluateQuests(s, bus);
    });
    if (!visitingNeighbor.isNpc && isCloudConfigured && ranch) {
      sendFriendInboxAction(visitingNeighbor.uid, ranch.uid, ranch.rancherName, 'help', { entityId: entity.id });
    }
  };

  // Action Queue processor — farmer walks to target, fills authentic brown progress bar, executes action!
  useEffect(() => {
    if (!entered || !ranch || actionQueue.length === 0) {
      setActiveProgress(null);
      return;
    }
    const head = actionQueue[0];
    const durationMs = (ranch.activeBoosts?.lightCharges ?? 0) > 0 ? 130 : 420;
    const startTs = performance.now();
    let raf = 0;

    const tick = (ts: number) => {
      const p = Math.min(1, (ts - startTs) / durationMs);
      setActiveProgress({ entityId: head.entityId, progress: p, label: head.kind === 'hammer' ? 'Строю' : 'Работаю' });
      if (p >= 1) {
        setActiveProgress(null);
        setRanch((prev) => {
          if (!prev) return prev;
          const next = cloneState(prev);
          next.updatedAt = Date.now();
          if ((next.activeBoosts?.lightCharges ?? 0) > 0) {
            next.activeBoosts.lightCharges = Math.max(0, (next.activeBoosts.lightCharges ?? 1) - 1);
          }
          if (head.kind === 'hammer') {
            buildHammerStep(next, head.entityId, busRef.current);
            window.setTimeout(() => setActionQueue((q) => q.slice(1)), 0);
          } else {
            const res = interactWithEntity(next, head.entityId, busRef.current, false);
            if (res.needsWarning) {
              const warnModal: ActiveModal = {
                type: 'predatorWarn',
                entityId: head.entityId,
                extraEnergy: res.needsWarning.extraEnergy,
                predatorName: res.needsWarning.predator.kind,
              };
              window.setTimeout(() => {
                setModal(warnModal);
                setActionQueue([]);
              }, 0);
            } else {
              window.setTimeout(() => setActionQueue((q) => q.slice(1)), 0);
            }
          }
          return next;
        });
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actionQueue[0]?.id, entered]);

  const openBuildingInterior = (kind: string) => {
    const def = BUILDING_BY_ID[kind];
    const m = def?.opensModal;
    if (m === 'shooting') setModal({ type: 'shooting' });
    else if (m === 'fishing') setModal({ type: 'fishing' });
    else if (m === 'poker') setModal({ type: 'poker' });
    else if (m === 'trading') setModal({ type: 'trading' });
    else if (m === 'storage') setModal({ type: 'storage', tab: 'storage' });
    else if (m === 'neighbors') setModal({ type: 'postOffice' });
    else if (m === 'ranch') setModal({ type: 'ranchHub' });
    else if (m === 'atelier') setModal({ type: 'atelier' });
    else if (m === 'academy') setModal({ type: 'academy' });
    else if (m === 'workshop') setModal({ type: 'workshop', buildingId: kind });
    else if (m === 'land') setModal({ type: 'landOffice', initialTab: 'expand' });
    else if (m === 'sheriff') setModal({ type: 'sheriff' });
    else if (m === 'zoo') setModal({ type: 'zooShop' });
    else if (m === 'sheepfarm') setModal({ type: 'sheepFarm' });
    else if (m === 'greenhouse') setModal({ type: 'greenhouse' });
    else if (m === 'shed') setModal({ type: 'shed', title: kind === 'mine' ? 'Шахта и верстак' : 'Сарай и верстак' });
    else if (m === 'ranger') setModal({ type: 'rangerLodge' });
    else if (m === 'santa') setModal({ type: 'santaHouse' });
    else if (m === 'train') setModal({ type: 'train' });
  };

  const handleEntityClick = (entity: WorldEntity, sx: number, sy: number) => {
    if (!ranch) return;
    setContextMenu(null);
    setRadialMenu(null);
    setQuickSeedPlotId(null);

    if (visitingNeighbor) {
      handleNeighborHelp(entity);
      return;
    }

    // Tool modes (Move / Rotate / Store / Sell)
    if (toolMode === 'rotate') {
      mutateRanch((s, bus) => {
        const target = s.entities.find((e) => e.id === entity.id);
        if (target) {
          target.flipped = !target.flipped;
          bus.onSound('click');
        }
      });
      return;
    }

    if (toolMode === 'move') {
      if (entity.type === 'predator' || entity.type === 'obstacle') {
        pushToast('Хищников и дикий лес нельзя перемещать!', 'info');
        return;
      }
      setPlacement({
        kind: 'move',
        itemId: entity.kind,
        sizeW: entity.sizeW,
        sizeH: entity.sizeH,
        movingEntityId: entity.id,
        flipped: entity.flipped,
      });
      setToolMode('cursor');
      return;
    }

    if (toolMode === 'store') {
      if (entity.type === 'obstacle' || entity.type === 'predator' || entity.type === 'plot') {
        pushToast('Этот объект нельзя убрать на склад.', 'info');
        return;
      }
      mutateRanch((s, bus) => {
        const idx = s.entities.findIndex((e) => e.id === entity.id);
        if (idx === -1) return;
        const [removed] = s.entities.splice(idx, 1);
        const prefix =
          removed.type === 'animal' ? 'ani_'
          : removed.type === 'building' ? 'bldg_'
          : removed.type === 'tree' ? 'tree_'
          : 'deco_';
        s.inventory[`${prefix}${removed.kind}`] = (s.inventory[`${prefix}${removed.kind}`] ?? 0) + 1;
        bus.onSound('click');
        bus.onToast('Убрано на склад!', 'info');
      });
      return;
    }

    if (toolMode === 'sell') {
      if (entity.type === 'predator' || entity.type === 'obstacle') {
        pushToast('Сначала прогони хищника или расчисти участок!', 'info');
        return;
      }
      mutateRanch((s, bus) => {
        const idx = s.entities.findIndex((e) => e.id === entity.id);
        if (idx === -1) return;
        const [removed] = s.entities.splice(idx, 1);
        let refund = 10;
        if (removed.type === 'animal') refund = Math.round((ANIMAL_BY_ID[removed.kind]?.coinCost ?? 40) * 0.5);
        if (removed.type === 'tree') refund = Math.round((TREE_BY_ID[removed.treeId ?? removed.kind]?.coinCost ?? 100) * 0.5);
        if (removed.type === 'building') refund = Math.round((BUILDING_BY_ID[removed.kind]?.coinCost ?? 100) * 0.5);
        if (removed.type === 'decoration') refund = Math.round((DECORATION_BY_ID[removed.kind]?.coinCost ?? 20) * 0.5);
        s.resources.coins += refund;
        bus.onSound('coin');
        bus.onToast(`Продано за +${refund} монет!`, 'gold');
      });
      return;
    }

    // Authentic Phase 1 direct map hammering on unfinished scaffolding!
    if (entity.type === 'building' && !entity.constructed) {
      const def = BUILDING_BY_ID[entity.kind];
      const reqHits = entity.hitsRequired ?? def?.hitsRequired ?? 4;
      if ((entity.hitsDone ?? 0) < reqHits) {
        setActionQueue((prev) => {
          if (prev.length >= 10) return prev;
          return [...prev, { id: genId('aq'), entityId: entity.id, tx: entity.x + entity.sizeW / 2, ty: entity.y + entity.sizeH + 0.25, kind: 'hammer' }];
        });
      } else {
        setModal({ type: 'construction', entityId: entity.id });
      }
      return;
    }

    // Authentic wooden-plank Context Menu on constructed buildings!
    if (entity.type === 'building' && entity.constructed) {
      setContextMenu({ entityId: entity.id, x: sx, y: sy });
      return;
    }

    // Empty plowed plot opens compact Quick Seed picker bar!
    if (entity.type === 'plot' && !entity.cropId) {
      setQuickSeedPlotId(entity.id);
      return;
    }

    // Queue obstacle/crop/tree/animal/predator action with brown progress bar & walking!
    setActionQueue((prev) => {
      if (prev.length >= 10) return prev;
      const sameCount = prev.filter((q) => q.entityId === entity.id).length;
      if (sameCount >= 5) return prev;
      return [...prev, { id: genId('aq'), entityId: entity.id, tx: entity.x + entity.sizeW / 2, ty: entity.y + entity.sizeH + 0.25, kind: 'interact' }];
    });
  };

  const handleTileClick = (tx: number, ty: number) => {
    if (!ranch || !placement || visitingNeighbor) return;

    mutateRanch((s, bus) => {
      if (placement.kind === 'plow') {
        if (s.resources.coins < 15 || s.resources.energy < 1) {
          bus.onToast('Нужно 15 монет и 1⚡ для вспашки грядки!', 'danger');
          return;
        }
        if (!canPlaceAt(s, tx, ty, 1, 1, undefined, false)) {
          bus.onToast('Это место занято!', 'danger');
          return;
        }
        s.resources.coins -= 15;
        s.resources.energy -= 1;
        s.entities.push({
          id: genId('plot'),
          type: 'plot',
          kind: 'plot',
          x: tx,
          y: ty,
          sizeW: 1,
          sizeH: 1,
          cropId: null,
          plantedAt: 0,
          withered: false,
        });
        addStat(s, 'plotsPlowed', 1);
        grantXp(s, 2, bus);
        bus.onSound('plow');
        evaluateQuests(s, bus);
        return;
      }

      if (placement.kind === 'crop') {
        const crop = CROP_BY_ID[placement.itemId];
        if (!crop) return;
        let plot = s.entities.find((e) => e.type === 'plot' && e.x === tx && e.y === ty);
        if (!plot) {
          // Friendly UX: auto-plow empty tile for 15 coins + 1 energy when planting!
          if (!canPlaceAt(s, tx, ty, 1, 1, undefined, false)) {
            bus.onToast('Сначала расчисти это место или нажми на пустую грядку!', 'danger');
            return;
          }
          if (s.resources.coins < crop.seedCost + 15 || s.resources.energy < 1) {
            bus.onToast(`Нужно ${crop.seedCost + 15} монет и 1⚡!`, 'danger');
            return;
          }
          s.resources.coins -= 15;
          s.resources.energy -= 1;
          plot = {
            id: genId('plot'),
            type: 'plot',
            kind: 'plot',
            x: tx,
            y: ty,
            sizeW: 1,
            sizeH: 1,
            cropId: null,
            plantedAt: 0,
            withered: false,
          };
          s.entities.push(plot);
          addStat(s, 'plotsPlowed', 1);
        }
        if (plot.cropId) {
          bus.onToast('На этой грядке уже что-то растёт!', 'info');
          return;
        }
        if (s.resources.coins < crop.seedCost) {
          bus.onToast(`Не хватает монет! Нужно ${crop.seedCost}.`, 'danger');
          return;
        }
        s.resources.coins -= crop.seedCost;
        plot.cropId = crop.id;
        plot.plantedAt = Date.now();
        plot.withered = false;
        addStat(s, 'cropsPlanted', 1);
        grantXp(s, 2, bus);
        bus.onSound('plant');
        evaluateQuests(s, bus);
        return;
      }

      if (placement.kind === 'tree') {
        const tDef = TREE_BY_ID[placement.itemId];
        if (!tDef) return;
        if (!canPlaceAt(s, tx, ty, 1, 1, undefined, false)) {
          bus.onToast('Место занято! Выбери свободную полянку.', 'danger');
          return;
        }
        if (placement.source === 'storage') {
          const key = `tree_${tDef.id}`;
          if ((s.inventory[key] ?? 0) < 1) { setPlacement(null); return; }
          s.inventory[key] -= 1;
        } else {
          if (s.resources.coins < tDef.coinCost) {
            bus.onToast(`Не хватает монет! Нужно ${tDef.coinCost}.`, 'danger');
            return;
          }
          s.resources.coins -= tDef.coinCost;
        }
        const nowTs = Date.now();
        s.entities.push({
          id: genId('tree'),
          type: 'tree',
          kind: tDef.id,
          treeId: tDef.id,
          x: tx,
          y: ty,
          sizeW: 1,
          sizeH: 1,
          plantedAt: nowTs,
          readyAt: nowTs + getEffectiveTreeHarvestSec(tDef.id, s.speedMode) * 1000,
          harvestCount: 0,
        });
        addStat(s, 'cropsPlanted', 1);
        grantXp(s, tDef.xpYield, bus);
        bus.onSound('plant');
        bus.onToast(`Посажено дерево: ${tDef.name}!`, 'green');
        evaluateQuests(s, bus);
        if (placement.source === 'storage') setPlacement(null);
        return;
      }

      if (placement.kind === 'move' && placement.movingEntityId) {
        const ent = s.entities.find((e) => e.id === placement.movingEntityId);
        if (!ent) return;
        const allowPath = ent.kind !== 'path_cobble';
        if (!canPlaceAt(s, tx, ty, ent.sizeW, ent.sizeH, ent.id, allowPath)) {
          bus.onToast('Сюда нельзя поставить — место занято!', 'danger');
          return;
        }
        ent.x = tx;
        ent.y = ty;
        bus.onSound('click');
        setPlacement(null);
        return;
      }

      if (placement.kind === 'entity' && placement.entityType) {
        const isPath = placement.itemId === 'path_cobble';
        if (!canPlaceAt(s, tx, ty, placement.sizeW, placement.sizeH, undefined, !isPath)) {
          bus.onToast('Место занято! Выбери свободную площадку.', 'danger');
          return;
        }

        if (placement.source === 'storage') {
          const prefix =
            placement.entityType === 'animal' ? 'ani_' : placement.entityType === 'building' ? 'bldg_' : 'deco_';
          const key = `${prefix}${placement.itemId}`;
          if ((s.inventory[key] ?? 0) < 1) {
            setPlacement(null);
            return;
          }
          s.inventory[key] -= 1;
        } else {
          // Shop purchase
          if (placement.entityType === 'animal') {
            const def = ANIMAL_BY_ID[placement.itemId];
            if (!def || s.resources.coins < def.coinCost) {
              bus.onToast('Не хватает монет!', 'danger');
              return;
            }
            s.resources.coins -= def.coinCost;
            addStat(s, 'animalsBought', 1);
          } else if (placement.entityType === 'building') {
            const def = BUILDING_BY_ID[placement.itemId];
            if (!def || s.resources.coins < def.coinCost || s.resources.wood < def.woodCost) {
              bus.onToast('Не хватает монет или дров!', 'danger');
              return;
            }
            s.resources.coins -= def.coinCost;
            s.resources.wood -= def.woodCost;
          } else if (placement.entityType === 'decoration') {
            const def = DECORATION_BY_ID[placement.itemId];
            if (!def || s.resources.coins < def.coinCost) {
              bus.onToast('Не хватает монет!', 'danger');
              return;
            }
            s.resources.coins -= def.coinCost;
            grantXp(s, def.xpBonus, bus);
            if (def.seasonTag === 'winter') addStat(s, 'winterDecoPlaced', 1);
          }
        }

        const newEnt: WorldEntity = {
          id: genId(placement.entityType.slice(0, 3)),
          type: placement.entityType,
          kind: placement.itemId,
          x: tx,
          y: ty,
          sizeW: placement.sizeW,
          sizeH: placement.sizeH,
          flipped: placement.flipped,
        };
        if (placement.entityType === 'animal') {
          newEnt.stage = 'baby';
          newEnt.fedCount = 0;
          newEnt.needsFeed = true;
          newEnt.readyAt = Date.now() - 1000;
        } else if (placement.entityType === 'building') {
          const def = BUILDING_BY_ID[placement.itemId];
          const fromStorage = placement.source === 'storage';
          newEnt.constructed = fromStorage;
          newEnt.hitsDone = fromStorage ? def?.hitsRequired ?? 4 : 0;
          newEnt.hitsRequired = def?.hitsRequired ?? 4;
          newEnt.materialsAdded = {};
          newEnt.lastCollectedAt = Date.now();
        }
        s.entities.push(newEnt);
        bus.onSound(placement.entityType === 'animal' ? placement.itemId : 'hammer');
        evaluateQuests(s, bus);

        // Keep placement active for fences/paths/decor so painting rows is effortless!
        const def = DECORATION_BY_ID[placement.itemId];
        if (!(placement.source === 'shop' && (def?.isFence || def?.isPath))) {
          setPlacement(null);
        }
      }
    });
  };

  const handleUsePotion = (potionId: string) => {
    mutateRanch((s, bus) => {
      if ((s.boosts?.[potionId] ?? 0) < 1) return;
      s.boosts[potionId] -= 1;
      const nowMs = Date.now();
      if (potionId === 'luck') s.activeBoosts.luckUntil = Math.max(nowMs, s.activeBoosts.luckUntil ?? 0) + 3600_000;
      if (potionId === 'honey') s.activeBoosts.honeyCharges = (s.activeBoosts.honeyCharges ?? 0) + 50;
      if (potionId === 'bear') s.activeBoosts.bearCharges = (s.activeBoosts.bearCharges ?? 0) + 5;
      if (potionId === 'firewater') s.activeBoosts.fireCharges = (s.activeBoosts.fireCharges ?? 0) + 5;
      if (potionId === 'bull') s.activeBoosts.bullCharges = (s.activeBoosts.bullCharges ?? 0) + 2;
      if (potionId === 'lightning') s.activeBoosts.lightCharges = (s.activeBoosts.lightCharges ?? 0) + 50;
      const p = POTIONS.find((x) => x.id === potionId);
      bus.onSound('levelUp');
      bus.onToast(`Активировано: ${p?.name ?? potionId}!`, 'gold');
    });
  };

  const handleSwitchLocation = (targetLoc: LocationId) => {
    setContextMenu(null);
    setRadialMenu(null);
    setQuickSeedPlotId(null);
    setActionQueue([]);
    setVisitingUid(null);
    setPlacement(null);
    mutateRanch((s, bus) => {
      const curLoc: LocationId = s.activeLocation ?? 'main';
      if (curLoc === targetLoc) return;
      if (!s.locations) s.locations = {};
      s.locations[curLoc] = { mapSize: s.mapSize, season: s.season, entities: s.entities };
      const dest = s.locations[targetLoc] ?? (targetLoc !== 'main' ? createLocationEntities(targetLoc) : undefined);
      if (!dest) return;
      s.activeLocation = targetLoc;
      s.mapSize = dest.mapSize;
      s.season = dest.season;
      s.entities = dest.entities;
      const locInfo = WORLD_LOCATIONS.find((l) => l.id === targetLoc);
      bus.onSound('trainWhistle');
      bus.onToast(
        targetLoc === 'main'
          ? 'С возвращением на основное ранчо!'
          : `Добро пожаловать: ${locInfo?.name ?? targetLoc}!`,
        'gold'
      );
    });
    window.setTimeout(() => canvasRef.current?.centerCamera(), 60);
  };

  const handleEatFoodAmount = (amount: number) => {
    mutateRanch((s, bus) => {
      const use = Math.max(5, Math.floor(amount / 5) * 5);
      if (s.resources.food < use) {
        bus.onToast(`Нужно минимум ${use} еды!`, 'danger');
        return;
      }
      const gain = Math.floor(use / 5);
      s.resources.food -= use;
      s.resources.energy = Math.min(s.resources.maxEnergy + 30, s.resources.energy + gain);
      addStat(s, 'foodEaten', gain);
      bus.onSound('xp');
      bus.onToast(`+${gain}⚡ энергии!`, 'green');
      evaluateQuests(s, bus);
    });
  };

  const handleUseMeal = (mealId: string, qty: number) => {
    const meal = MEAL_BY_ID[mealId];
    if (!meal) return;
    mutateRanch((s, bus) => {
      const have = s.meals?.[mealId] ?? 0;
      const use = Math.min(have, Math.max(1, qty));
      if (use < 1) return;
      if (!s.meals) s.meals = {};
      s.meals[mealId] = have - use;
      const gain = meal.energy * use;
      s.resources.energy = Math.min(s.resources.maxEnergy + 40, s.resources.energy + gain);
      addStat(s, 'foodEaten', use);
      bus.onSound('levelUp');
      bus.onToast(`${meal.name} ×${use}: +${gain}⚡ энергии!`, 'gold');
      evaluateQuests(s, bus);
    });
  };

  const handleBuyOutfit = (outfitId: string) => {
    const o = AVATAR_OUTFITS.find((x) => x.id === outfitId);
    if (!o) return;
    mutateRanch((s, bus) => {
      if (!s.unlockedOutfits) s.unlockedOutfits = ['cowboy_classic', 'cowgirl_classic'];
      if (!s.unlockedOutfits.includes(outfitId)) {
        if (s.resources.coins < o.coinCost) {
          bus.onToast('Не хватает монет!', 'danger');
          return;
        }
        s.resources.coins -= o.coinCost;
        s.unlockedOutfits.push(outfitId);
        bus.onToast(`Куплен наряд: ${o.name}!`, 'gold');
      } else {
        bus.onToast(`Надет наряд: ${o.name}!`, 'green');
      }
      s.equippedOutfit = outfitId;
      s.avatarGender = o.gender;
      bus.onSound('click');
    });
  };

  const handlePlantQuickSeed = (plotId: string, cropId: string) => {
    const crop = CROP_BY_ID[cropId];
    if (!crop) return;
    mutateRanch((s, bus) => {
      const base = s.entities.find((e) => e.id === plotId && e.type === 'plot');
      if (!base) return;
      const targets = s.seederActive && s.seederOwned
        ? s.entities.filter((e) => e.type === 'plot' && !e.cropId && e.x >= base.x && e.x <= base.x + 1 && e.y >= base.y && e.y <= base.y + 1)
        : !base.cropId ? [base] : [];
      let planted = 0;
      for (const pl of targets) {
        if (s.resources.coins < crop.seedCost) break;
        s.resources.coins -= crop.seedCost;
        pl.cropId = crop.id;
        pl.plantedAt = Date.now();
        pl.withered = false;
        addStat(s, 'cropsPlanted', 1);
        planted++;
      }
      if (planted > 0) {
        grantXp(s, planted * 2, bus);
        bus.onSound('plant');
        bus.onToast(`Посажено: ${crop.name} ×${planted}!`, 'green');
        evaluateQuests(s, bus);
      } else {
        bus.onToast('Не хватает монет или грядки заняты.', 'danger');
      }
    });
    setQuickSeedPlotId(null);
  };

  const handleScreenshot = () => {
    const dataUrl = canvasRef.current?.captureScreenshot();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `dikiy-zapad-${ranch?.rancherName ?? 'ranch'}.png`;
    a.click();
    pushToast('Скриншот ранчо сохранён! 📷', 'gold');
  };

  if (!entered || !ranch) {
    return (
      <>
        <SplashScreen
          hasExistingSave={Boolean(ranch)}
          existingName={ranch?.rancherName}
          onStart={(name, gender) => handleStartNew(name, gender)}
          onCustomize={(name, gender) => setSplashCreator({ name, gender })}
          onContinue={handleContinue}
        />
        {splashCreator && (
          <CharacterCreatorModal
            initialName={splashCreator.name}
            initialAvatar={createDefaultAvatar(splashCreator.gender)}
            confirmLabel="Начать игру!"
            onSave={(name, avatar) => handleStartNew(name.trim() || 'Ковбой', avatar.gender, avatar)}
            onClose={() => setSplashCreator(null)}
          />
        )}
      </>
    );
  }

  const activeConstructionEntity =
    modal?.type === 'construction'
      ? ranch.entities.find((e) => e.id === modal.entityId) ?? null
      : null;

  const viewEntities = visitingNeighbor ? visitingNeighbor.entities : ranch.entities;
  const viewMapSize = visitingNeighbor ? visitingNeighbor.mapSize : ranch.mapSize;
  const viewSeason = visitingNeighbor ? visitingNeighbor.season : ranch.season;

  return (
    <div className={`game-shell ${viewSeason === 'winter' ? 'winter' : ''}`}>
      <IsoCanvas
        ref={canvasRef}
        ranch={ranch}
        viewEntities={viewEntities}
        viewMapSize={viewMapSize}
        viewSeason={viewSeason}
        isVisiting={Boolean(visitingNeighbor)}
        toolMode={toolMode}
        placement={placement}
        actionQueue={actionQueue}
        activeProgress={activeProgress}
        lootDrops={lootDrops}
        floatingTexts={floatingTexts}
        onEntityClick={handleEntityClick}
        onEntityHold={(_ent, sx, sy) => setRadialMenu({ x: sx, y: sy })}
        onTileClick={handleTileClick}
        onCollectLoot={handleCollectLoot}
        onCancelPlacement={() => { setPlacement(null); setActionQueue([]); setContextMenu(null); setRadialMenu(null); setQuickSeedPlotId(null); }}
        onOpenExpand={() => setModal({ type: 'landOffice', initialTab: 'expand' })}
      />

      {!assetsReady && (
        <div style={{ position: 'fixed', bottom: 120, right: 160, background: 'rgba(42,24,10,0.8)', color: '#fff', padding: '4px 10px', borderRadius: 8, fontSize: 12 }}>
          Загрузка графики...
        </div>
      )}

      <TopHud
        ranch={ranch}
        now={now}
        onOpenEnergyStorage={() => setModal({ type: 'storage', tab: 'energy' })}
        onOpenMarket={(tab) => setModal({ type: 'market', tab })}
        onOpenSettings={() => setModal({ type: 'settings' })}
      />

      {actionQueue.length > 0 && (
        <div className="sq-queue-chip">
          <span>В очереди: {actionQueue.length}</span>
          <button className="btn-red" style={{ padding: '2px 7px', fontSize: 11 }} onClick={() => setActionQueue([])}>
            Стоп
          </button>
        </div>
      )}

      {contextMenu && (() => {
        const ent = ranch.entities.find((e) => e.id === contextMenu.entityId);
        if (!ent) return null;
        return (
          <BuildingContextMenu
            ranch={ranch}
            entity={ent}
            x={contextMenu.x}
            y={contextMenu.y}
            now={now}
            onClose={() => setContextMenu(null)}
            onCollectBonus={() => mutateRanch((s, bus) => collectBuildingIncome(s, ent.id, bus))}
            onEnter={() => openBuildingInterior(ent.kind)}
            onOpenStyle={() => setModal({ type: 'buildingStyle', entityId: ent.id })}
            onMove={() => setPlacement({ kind: 'move', itemId: ent.kind, sizeW: ent.sizeW, sizeH: ent.sizeH, movingEntityId: ent.id, flipped: ent.flipped })}
            onRotate={() => mutateRanch((s, bus) => { const t = s.entities.find((e) => e.id === ent.id); if (t) { t.flipped = !t.flipped; bus.onSound('click'); } })}
            onStore={() => mutateRanch((s, bus) => {
              const i = s.entities.findIndex((e) => e.id === ent.id);
              if (i === -1) return;
              s.entities.splice(i, 1);
              s.inventory[`bldg_${ent.kind}`] = (s.inventory[`bldg_${ent.kind}`] ?? 0) + 1;
              bus.onSound('click');
              bus.onToast('Здание убрано на склад!', 'info');
            })}
          />
        );
      })()}

      {radialMenu && (
        <RadialHoldMenu
          x={radialMenu.x}
          y={radialMenu.y}
          onClose={() => setRadialMenu(null)}
          onOpenCollections={() => setModal({ type: 'storage', tab: 'collections' })}
          onOpenShop={() => setModal({ type: 'market' })}
          onOpenStorage={() => setModal({ type: 'storage', tab: 'storage' })}
        />
      )}

      {quickSeedPlotId && (
        <QuickSeedBar
          ranch={ranch}
          onPlant={(cropId) => handlePlantQuickSeed(quickSeedPlotId, cropId)}
          onOpenMarket={() => { setQuickSeedPlotId(null); setModal({ type: 'market', tab: 'crops' }); }}
          onClose={() => setQuickSeedPlotId(null)}
        />
      )}

      {visitingNeighbor && (
        <VisitingBanner
          neighbor={visitingNeighbor}
          actionsLeft={
            ranch.neighborHelpToday[visitingNeighbor.uid]?.date === getTodayStr()
              ? ranch.neighborHelpToday[visitingNeighbor.uid].actionsLeft
              : 5
          }
          giftedToday={
            ranch.neighborHelpToday[visitingNeighbor.uid]?.date === getTodayStr() &&
            ranch.neighborHelpToday[visitingNeighbor.uid].gifted
          }
          onSendGift={() => {
            const today = getTodayStr();
            mutateRanch((s, bus) => {
              const cur = s.neighborHelpToday[visitingNeighbor.uid];
              s.neighborHelpToday[visitingNeighbor.uid] = {
                date: today,
                actionsLeft: cur?.date === today ? cur.actionsLeft : 5,
                gifted: true,
              };
              s.resources.reputation += 2;
              s.resources.coins += 60;
              bus.onSound('coin');
              bus.onToast(`Подарок отправлен соседу ${visitingNeighbor.name}! +60 монет, +2 репутация!`, 'gold');
            });
            if (!visitingNeighbor.isNpc && isCloudConfigured) {
              sendFriendInboxAction(visitingNeighbor.uid, ranch.uid, ranch.rancherName, 'gift', {
                itemKind: 'material',
                itemId: 'nails',
                amount: 2,
                label: 'Гвозди ×2',
              });
            }
          }}
          onGoHome={() => {
            setVisitingUid(null);
            canvasRef.current?.centerCamera();
          }}
        />
      )}

      <LeftSidebar
        ranch={ranch}
        onOpenFarmerPath={() => setModal({ type: 'farmerPath' })}
        onOpenQuest={(questId) => setModal({ type: 'quest', questId })}
        onOpenDaily={() => setModal({ type: 'daily' })}
        onUsePotion={handleUsePotion}
      />

      <RightSidebar
        ranch={ranch}
        now={now}
        toolMode={toolMode}
        onSetToolMode={(m) => {
          setPlacement(null);
          setToolMode(m);
        }}
        onOpenMarket={() => setModal({ type: 'market' })}
        onOpenStorage={(tab) => setModal({ type: 'storage', tab })}
        onOpenSettings={() => setModal({ type: 'settings' })}
        onOpenMastery={() => setModal({ type: 'mastery' })}
        onOpenTrading={() => setModal({ type: 'trading' })}
        onOpenPoker={() => setModal({ type: 'poker' })}
        onOpenTrain={() => setModal({ type: 'train' })}
        onOpenLocationMap={() => setModal({ type: 'locationMap' })}
        onToggleSeason={() =>
          mutateRanch((s, bus) => {
            s.season = s.season === 'winter' ? 'summer' : 'winter';
            if (s.season === 'winter') addStat(s, 'winterToggled', 1);
            bus.onSound('click');
            evaluateQuests(s, bus);
          })
        }
        onToggleMute={() => mutateRanch((s) => { s.sound.muted = !s.sound.muted; })}
        onToggleAnimations={() =>
          mutateRanch((s, bus) => {
            s.animationsEnabled = s.animationsEnabled === false ? true : false;
            bus.onToast(s.animationsEnabled ? 'Анимации включены!' : 'Анимации отключены', 'info');
          })
        }
        onZoomIn={() => canvasRef.current?.zoomIn()}
        onZoomOut={() => canvasRef.current?.zoomOut()}
        onCenter={() => canvasRef.current?.centerCamera()}
        onScreenshot={handleScreenshot}
      />

      <NeighborBar
        ranch={ranch}
        neighbors={allNeighbors}
        visitingUid={visitingUid}
        onVisit={(uid) => {
          soundEngine.play('click');
          setPlacement(null);
          setVisitingUid(uid);
          canvasRef.current?.centerCamera();
        }}
        onInvite={() => setModal({ type: 'invite' })}
        onOpenCharacterCreator={() => setModal({ type: 'characterCreator' })}
      />

      {placement && (
        <div className="placement-hint">
          <span>
            {placement.kind === 'plow'
              ? 'Кликни по пустой земле, чтобы вскопать грядку (15🪙 + 1⚡)'
              : placement.kind === 'crop'
              ? `Кликни по грядке или земле, чтобы посадить «${CROP_BY_ID[placement.itemId]?.name ?? placement.itemId}»`
              : placement.kind === 'tree'
              ? `Кликни по свободной земле, чтобы посадить «${TREE_BY_ID[placement.itemId]?.name ?? placement.itemId}»`
              : 'Кликни по свободной клетке для размещения'}
          </span>
          <button className="btn-red" style={{ padding: '3px 10px', fontSize: 12 }} onClick={() => setPlacement(null)}>
            Готово (Esc)
          </button>
        </div>
      )}

      <ToastLayer toasts={toasts} />

      {/* ===== MODALS ===== */}
      {modal?.type === 'predatorWarn' && (
        <MashaDialogModal
          title="Внимание: рядом хищник!"
          speaker="masha"
          season={ranch.season}
          body={
            <div>
              <strong>Это действие потребует больше энергии чем обычно. Вы хотите продолжить?</strong>
              <div style={{ fontSize: 12.5, color: '#8a231c', marginTop: 8 }}>
                (Дополнительно +{modal.extraEnergy}⚡ из-за хищника поблизости. Прогони его, чтобы работать дёшево!)
              </div>
            </div>
          }
          primaryLabel="Да"
          secondaryLabel="Нет"
          onPrimary={() => {
            const eid = modal.entityId;
            setModal(null);
            mutateRanch((s, bus) => {
              interactWithEntity(s, eid, bus, true);
            });
          }}
          onSecondary={() => setModal(null)}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'quest' && (() => {
        const q = QUEST_BY_ID[modal.questId];
        const qp = q ? ranch.quests[q.id] : null;
        if (!q || !qp) return null;
        return (
          <MashaDialogModal
            title={q.title}
            speaker={q.giver}
            season={ranch.season}
            completed={qp.completed}
            hint={`Награда: 🪙${q.reward.coins}, ⭐${q.reward.xp}${q.reward.bucks ? `, 💵${q.reward.bucks}` : ''}${q.reward.materialId ? `, ${MATERIAL_BY_ID[q.reward.materialId]?.name} ×${q.reward.materialQty}` : ''}`}
            body={
              <div>
                <p style={{ marginTop: 0, marginBottom: 8 }}>{qp.completed ? q.outro : q.intro}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {q.goals.map((g) => {
                    const cur = Math.min(ranch.stats[g.statKey] ?? 0, g.target);
                    const done = cur >= g.target;
                    return (
                      <div key={g.id} className={`sq-quest-row ${done ? 'done' : ''}`} style={{ padding: '6px 10px' }}>
                        <span style={{ fontSize: 12.5, fontWeight: 800, color: done ? '#216e11' : '#3d2108' }}>
                          {g.label}
                        </span>
                        <span className={`sq-ribbon ${done ? 'done' : ''}`}>
                          {cur} из {g.target}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            }
            primaryLabel={qp.completed ? 'Забрать награду!' : 'OK'}
            onPrimary={() => {
              if (qp.completed) {
                mutateRanch((s, bus) => {
                  claimQuestReward(s, q.id, bus);
                });
              }
              setModal(null);
            }}
            onClose={() => setModal(null)}
          />
        );
      })()}

      {modal?.type === 'levelUp' && (
        <MashaDialogModal
          title="🎉 Новый уровень!"
          speaker="masha"
          season={ranch.season}
          body={
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 42 }}>⭐ {modal.level}</div>
              <strong>Поздравляем! Ты достиг {modal.level}-го уровня!</strong>
              <div style={{ marginTop: 6, fontSize: 13, color: '#2f9b1a' }}>
                +1 Агробакс 💵 • +{modal.level * 120} монет 🪙 • Энергия полностью восстановлена ⚡!
              </div>
            </div>
          }
          primaryLabel="Ура!"
          onPrimary={() => setModal(null)}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'market' && (
        <MarketModal
          ranch={ranch}
          initialTab={modal.tab}
          onClose={() => setModal(null)}
          onOpenStorage={() => setModal({ type: 'storage', tab: 'storage' })}
          onStartPlacement={(p) => {
            setToolMode('cursor');
            setPlacement(p);
          }}
          onBuyMaterial={(matId) => {
            const mat = MATERIAL_BY_ID[matId];
            if (!mat) return;
            mutateRanch((s, bus) => {
              if (s.resources.coins < mat.coinPrice) {
                bus.onToast('Не хватает монет!', 'danger');
                return;
              }
              s.resources.coins -= mat.coinPrice;
              s.materials[matId] = (s.materials[matId] ?? 0) + 1;
              bus.onSound('coin');
              bus.onToast(`Куплено: ${mat.icon} ${mat.name}!`, 'green');
            });
          }}
          onBuyPotion={(potionId) => {
            const p = POTIONS.find((x) => x.id === potionId);
            if (!p) return;
            mutateRanch((s, bus) => {
              if (s.resources.coins < p.coinPrice) {
                bus.onToast('Не хватает монет!', 'danger');
                return;
              }
              s.resources.coins -= p.coinPrice;
              s.boosts[potionId] = (s.boosts[potionId] ?? 0) + 1;
              bus.onSound('coin');
              bus.onToast(`Куплено зелье: ${p.name}!`, 'green');
            });
          }}
          onBuyExtra={(extraId) => {
            const ex = SHOP_EXTRAS.find((x) => x.id === extraId);
            if (!ex) return;
            mutateRanch((s, bus) => {
              if (s.resources.coins < ex.coinPrice) {
                bus.onToast('Не хватает монет!', 'danger');
                return;
              }
              s.resources.coins -= ex.coinPrice;
              if (extraId === 'ham') {
                s.resources.maxEnergy += 1;
                s.resources.energy += 1;
                bus.onToast('Вкусный окорок! Макс. энергия увеличена на +1 навсегда!', 'gold');
              } else if (extraId === 'revive') {
                for (const e of s.entities) {
                  if (e.type === 'plot' && e.withered) { e.withered = false; e.plantedAt = Date.now() - 86400_000; }
                }
                bus.onToast('Все увядшие культуры оживлены!', 'green');
              } else if (extraId === 'feed_all') {
                for (const e of s.entities) {
                  if (e.type === 'animal') { e.needsFeed = true; e.readyAt = Date.now() - 1000; }
                }
                bus.onToast('Комбикорм! Все животные готовы к кормлению!', 'green');
              } else if (extraId === 'energy_pack') {
                s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + 12);
                bus.onToast('+12 энергии!', 'gold');
              }
              bus.onSound('levelUp');
            });
          }}
          onBuyOutfit={handleBuyOutfit}
          onExpand={() => mutateRanch((s, bus) => expandTerritory(s, bus))}
        />
      )}

      {modal?.type === 'storage' && (
        <StorageCollectionsModal
          ranch={ranch}
          initialTab={modal.tab}
          onClose={() => setModal(null)}
          onTurnInCollection={(colId) => mutateRanch((s, bus) => turnInCollection(s, colId, bus))}
          onEatFoodAmount={handleEatFoodAmount}
          onUseMeal={handleUseMeal}
          onSellInventoryItem={(key, qty, unitPrice) =>
            mutateRanch((s, bus) => {
              const have = s.inventory[key] ?? 0;
              if (have < qty) return;
              s.inventory[key] -= qty;
              const earned = qty * unitPrice;
              s.resources.coins += earned;
              addStat(s, 'coinsEarned', earned);
              bus.onSound('coin');
              bus.onToast(`Продано за +${earned} монет!`, 'gold');
            })
          }
          onStartPlacement={(p) => {
            setToolMode('cursor');
            setPlacement(p);
          }}
          onClaimGift={(giftId) =>
            mutateRanch((s, bus) => {
              const idx = s.pendingGifts.findIndex((g) => g.id === giftId);
              if (idx === -1) return;
              const [g] = s.pendingGifts.splice(idx, 1);
              if (g.itemKind === 'material' && g.itemId) s.materials[g.itemId] = (s.materials[g.itemId] ?? 0) + g.amount;
              if (g.itemKind === 'food') s.resources.food += g.amount;
              if (g.itemKind === 'wood') s.resources.wood += g.amount;
              if (g.itemKind === 'coin') s.resources.coins += g.amount;
              if (g.itemKind === 'energy') s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + g.amount);
              bus.onSound('coin');
              bus.onToast(`Получено: ${g.label}`, 'green');
            })
          }
          onClaimAllGifts={() =>
            mutateRanch((s, bus) => {
              for (const g of s.pendingGifts) {
                if (g.itemKind === 'material' && g.itemId) s.materials[g.itemId] = (s.materials[g.itemId] ?? 0) + g.amount;
                if (g.itemKind === 'food') s.resources.food += g.amount;
                if (g.itemKind === 'wood') s.resources.wood += g.amount;
                if (g.itemKind === 'coin') s.resources.coins += g.amount;
                if (g.itemKind === 'energy') s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + g.amount);
              }
              s.pendingGifts = [];
              bus.onSound('levelUp');
              bus.onToast('Все подарки приняты!', 'gold');
            })
          }
        />
      )}

      {modal?.type === 'construction' && activeConstructionEntity && (
        <ConstructionModal
          ranch={ranch}
          entity={activeConstructionEntity}
          onClose={() => setModal(null)}
          onHammer={() => mutateRanch((s, bus) => buildHammerStep(s, activeConstructionEntity.id, bus))}
          onAddMaterial={(matId, buy) =>
            mutateRanch((s, bus) => addBuildingMaterial(s, activeConstructionEntity.id, matId, buy, bus))
          }
          onFinishWithBucks={() =>
            mutateRanch((s, bus) => {
              finishBuildingWithBucks(s, activeConstructionEntity.id, bus);
              setModal(null);
            })
          }
        />
      )}

      {modal?.type === 'farmerPath' && (
        <FarmerPathModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onClaimChapter={(ch) => mutateRanch((s, bus) => claimFarmerChapter(s, ch, bus))}
        />
      )}

      {modal?.type === 'mastery' && (
        <MasteryModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onClaimStatue={(mId) =>
            mutateRanch((s, bus) => {
              const m = MASTERIES.find((x) => x.id === mId);
              if (!m || s.claimedStatues.includes(mId)) return;
              s.claimedStatues.push(mId);
              s.inventory[`deco_${m.statueDecoId}`] = (s.inventory[`deco_${m.statueDecoId}`] ?? 0) + 1;
              addStat(s, 'statuesClaimed', 1);
              grantXp(s, 75, bus);
              bus.onSound('buildComplete');
              bus.onToast(`Золотая статуя «${m.title}» добавлена на Склад!`, 'gold');
              evaluateQuests(s, bus);
            })
          }
        />
      )}

      {modal?.type === 'trading' && (
        <TradingQuarterModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onFulfillOrder={(orderId) =>
            mutateRanch((s, bus) => {
              const ord = s.tradingQuarter.orders.find((o) => o.id === orderId);
              if (!ord || ord.completed) return;
              if (ord.itemId === 'wood') {
                if (s.resources.wood < ord.qty) return;
                s.resources.wood -= ord.qty;
              } else if (ord.itemId === 'food') {
                if (s.resources.food < ord.qty) return;
                s.resources.food -= ord.qty;
              } else {
                if ((s.inventory[ord.itemId] ?? 0) < ord.qty) return;
                s.inventory[ord.itemId] -= ord.qty;
              }
              const bonus = hasConstructedBuilding(s, 'market') ? 1.15 : 1.0;
              const payout = Math.round(ord.coinReward * bonus);
              ord.completed = true;
              s.resources.coins += payout;
              addStat(s, 'coinsEarned', payout);
              addStat(s, 'ordersCompleted', 1);
              if (ord.materialReward) {
                s.materials[ord.materialReward] = (s.materials[ord.materialReward] ?? 0) + 1;
              }
              grantXp(s, ord.xpReward, bus);
              bus.onSound('coin');
              bus.onToast(`Заказ выполнен! +${payout} монет!`, 'gold');
              evaluateQuests(s, bus);
            })
          }
          onBuyMaterial={(matId) => {
            const mat = MATERIAL_BY_ID[matId];
            if (!mat) return;
            mutateRanch((s, bus) => {
              if (s.resources.coins < mat.coinPrice) return;
              s.resources.coins -= mat.coinPrice;
              s.materials[matId] = (s.materials[matId] ?? 0) + 1;
              bus.onSound('coin');
              bus.onToast(`Куплено: ${mat.icon} ${mat.name}!`, 'green');
            });
          }}
          onSellWoodOrFood={(kind, qty, coins) =>
            mutateRanch((s, bus) => {
              if (s.resources[kind] < qty) return;
              s.resources[kind] -= qty;
              s.resources.coins += coins;
              addStat(s, 'coinsEarned', coins);
              bus.onSound('coin');
              bus.onToast(`Продано за +${coins} монет!`, 'gold');
            })
          }
        />
      )}

      {modal?.type === 'train' && (
        <TrainModal
          ranch={ranch}
          now={now}
          onClose={() => setModal(null)}
          onFillCrate={(crateId) =>
            mutateRanch((s, bus) => {
              const crate = s.train.crates.find((c) => c.id === crateId);
              if (!crate || crate.filled) return;
              if (crate.itemId === 'wood') {
                if (s.resources.wood < crate.required) return;
                s.resources.wood -= crate.required;
              } else if (crate.itemId === 'food') {
                if (s.resources.food < crate.required) return;
                s.resources.food -= crate.required;
              } else {
                if ((s.inventory[crate.itemId] ?? 0) < crate.required) return;
                s.inventory[crate.itemId] -= crate.required;
              }
              crate.filled = true;
              s.resources.coins += crate.coinReward;
              addStat(s, 'coinsEarned', crate.coinReward);
              grantXp(s, crate.xpReward, bus);
              bus.onSound('coin');
              bus.onToast(`Вагон «${crate.name}» загружен! +${crate.coinReward} монет!`, 'green');
            })
          }
          onSendTrain={() => {
            canvasRef.current?.triggerTrainPass();
            mutateRanch((s, bus) => {
              const sec = Math.max(25, Math.round(300 * SPEED_CONFIG[s.speedMode].timeMult));
              s.train.status = 'departed';
              s.train.returnsAt = Date.now() + sec * 1000;
              s.train.tripsCompleted += 1;
              s.train.crates = generateTrainCrates();
              addStat(s, 'trainsSent', 1);
              s.resources.coins += 250;
              const drop1 = maybeDropMaterial(7, 7, 1.0);
              const drop2 = maybeDropMaterial(7, 7, 1.0);
              if (drop1?.itemId) s.materials[drop1.itemId] = (s.materials[drop1.itemId] ?? 0) + 1;
              if (drop2?.itemId) s.materials[drop2.itemId] = (s.materials[drop2.itemId] ?? 0) + 1;
              if (s.train.tripsCompleted % 2 === 1) s.resources.bucks += 1;
              grantXp(s, 65, bus);
              bus.onSound('trainWhistle');
              bus.onToast('Ту-туу! Поезд отправлен! +2 стройматериала и +250 монет!', 'gold');
              evaluateQuests(s, bus);
            });
            setModal(null);
          }}
          onTravel={handleSwitchLocation}
        />
      )}

      {modal?.type === 'daily' && (
        <DailyBonusModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onClaim={() =>
            mutateRanch((s, bus) => {
              const today = getTodayStr();
              if (s.dailyStreak.lastClaimDate === today) return;
              const reward = DAILY_REWARDS.find((r) => r.day === s.dailyStreak.day) ?? DAILY_REWARDS[0];
              s.resources.coins += reward.coins;
              if (reward.food) s.resources.food += reward.food;
              if (reward.wood) s.resources.wood += reward.wood;
              if (reward.energy) s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + reward.energy);
              if (reward.bucks) s.resources.bucks += reward.bucks;
              if (reward.materialId && reward.materialQty) {
                s.materials[reward.materialId] = (s.materials[reward.materialId] ?? 0) + reward.materialQty;
              }
              s.dailyStreak = {
                day: s.dailyStreak.day >= 5 ? 1 : s.dailyStreak.day + 1,
                lastClaimDate: today,
              };
              bus.onSound('levelUp');
              bus.onToast(`Ежедневный бонус получен: ${reward.label}!`, 'gold');
            })
          }
        />
      )}

      {modal?.type === 'poker' && (
        <PokerModal
          coins={ranch.resources.coins}
          hasSaloon={hasConstructedBuilding(ranch, 'taverna')}
          onClose={() => setModal(null)}
          onFinishRound={(deltaCoins, won, xp, wonBuck) =>
            mutateRanch((s, bus) => {
              s.resources.coins = Math.max(0, s.resources.coins + deltaCoins);
              if (deltaCoins > 0) addStat(s, 'coinsEarned', deltaCoins);
              if (won) addStat(s, 'pokerWins', 1);
              if (wonBuck) s.resources.bucks += 1;
              addStat(s, 'minigamesPlayed', 1);
              grantXp(s, xp, bus);
              evaluateQuests(s, bus);
            })
          }
        />
      )}

      {modal?.type === 'shooting' && (
        <ShootingGalleryModal
          onClose={() => setModal(null)}
          onComplete={(score, coins, xp) =>
            mutateRanch((s, bus) => {
              s.resources.coins += coins;
              addStat(s, 'coinsEarned', coins);
              addStat(s, 'shootingGames', 1);
              addStat(s, 'minigamesPlayed', 1);
              const col = maybeDropCollection(s, 7, 7, 'marksman', 0.85);
              if (col?.itemId) {
                s.collections[col.itemId] = (s.collections[col.itemId] ?? 0) + 1;
                bus.onToast(`Найдено в тире: ${col.label}!`, 'info');
              }
              const mat = maybeDropMaterial(7, 7, 0.35, ['glass', 'nails']);
              if (mat?.itemId) s.materials[mat.itemId] = (s.materials[mat.itemId] ?? 0) + 1;
              grantXp(s, xp, bus);
              bus.onToast(`Тир завершён (${score} очков): +${coins} монет!`, 'gold');
              evaluateQuests(s, bus);
            })
          }
        />
      )}

      {modal?.type === 'fishing' && (
        <FishingModal
          onClose={() => setModal(null)}
          onCatch={(fishName, coins, food, xp) =>
            mutateRanch((s, bus) => {
              s.resources.coins += coins;
              s.resources.food += food;
              addStat(s, 'coinsEarned', coins);
              addStat(s, 'fishCaught', 1);
              addStat(s, 'minigamesPlayed', 1);
              const col = maybeDropCollection(s, 7, 7, 'fisher', 0.55);
              if (col?.itemId) {
                s.collections[col.itemId] = (s.collections[col.itemId] ?? 0) + 1;
                bus.onToast(`Выловлено: ${col.label}!`, 'info');
              }
              const mat = maybeDropMaterial(7, 7, 0.25, ['shingles', 'rope']);
              if (mat?.itemId) s.materials[mat.itemId] = (s.materials[mat.itemId] ?? 0) + 1;
              grantXp(s, xp, bus);
              bus.onToast(`${fishName}: +${coins} монет, +${food} еды!`, 'green');
              evaluateQuests(s, bus);
            })
          }
        />
      )}

      {modal?.type === 'settings' && (
        <SettingsModal
          ranch={ranch}
          cloudUserEmail={cloudUserEmail}
          cloudStatus={cloudStatus}
          onClose={() => setModal(null)}
          onUpdate={(fn) =>
            mutateRanch((s, bus) => {
              fn(s);
              evaluateQuests(s, bus);
            })
          }
          onCloudAuth={async (email, password, register) => {
            const u = await cloudSignInEmail(email, password, register);
            setCloudUserEmail(u.email ?? null);
            setCloudStatus(`Подключено к Firebase (${u.email})`);
            await saveCloudRanch(ranch);
          }}
          onResetRanch={() => {
            clearLocalSave();
            const fresh = createStarterRanch(ranch.uid, ranch.rancherName, ranch.avatarGender);
            setRanch(fresh);
            saveLocalSave(fresh);
            setModal(null);
            pushToast('Ранчо начато заново!', 'info');
          }}
          onImportSave={(json) => {
            try {
              const parsed = JSON.parse(json) as RanchState;
              if (!parsed.entities || !parsed.resources) throw new Error('Неверный формат');
              setRanch(parsed);
              saveLocalSave(parsed);
              setModal(null);
              pushToast('Сохранение загружено!', 'green');
            } catch {
              pushToast('Ошибка чтения файла сохранения!', 'danger');
            }
          }}
        />
      )}

      {modal?.type === 'workshop' && (
        <WorkshopModal
          ranch={ranch}
          buildingId={modal.buildingId}
          onClose={() => setModal(null)}
          onCraft={(recipeId) => mutateRanch((s, bus) => craftRecipeInState(s, recipeId, bus))}
          onOpenPoker={() => setModal({ type: 'poker' })}
          onToggleSeeder={() => mutateRanch((s, bus) => {
            s.seederActive = !s.seederActive;
            bus.onToast(s.seederActive ? 'Сеялка 2×2 включена!' : 'Сеялка выключена', 'info');
          })}
          onEatMeal={(mealId) => handleUseMeal(mealId, 1)}
          onUsePotion={handleUsePotion}
        />
      )}

      {modal?.type === 'ranchHub' && (
        <RanchHubModal
          ranch={ranch}
          now={now}
          onClose={() => setModal(null)}
          onActivateManual={(mult, hours, buckCost) =>
            mutateRanch((s, bus) => {
              if (s.resources.bucks < buckCost) { bus.onToast('Не хватает агробаксов!', 'danger'); return; }
              s.resources.bucks -= buckCost;
              s.manualMasteryBoost = { mult, until: Date.now() + hours * 3600_000 };
              bus.onSound('levelUp');
              bus.onToast(`Справочник ×${mult} активирован на ${hours} ч.!`, 'gold');
            })
          }
          onOpenQuest={(questId) => setModal({ type: 'quest', questId })}
          onOpenMastery={() => setModal({ type: 'mastery' })}
        />
      )}

      {modal?.type === 'atelier' && (
        <AtelierModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onHireRole={(roleId) =>
            mutateRanch((s, bus) => {
              const r = ATELIER_ROLES.find((x) => x.id === roleId);
              if (!r || s.atelierStaff?.[roleId]) return;
              if (s.resources.coins < r.hireCoins) { bus.onToast('Не хватает монет!', 'danger'); return; }
              s.resources.coins -= r.hireCoins;
              if (!s.atelierStaff) s.atelierStaff = {};
              s.atelierStaff[roleId] = 'Нанят';
              bus.onSound('levelUp');
              bus.onToast(`${r.title} приступил к работе! (${r.perk})`, 'gold');
            })
          }
          onBuyOutfit={handleBuyOutfit}
          onOpenCharacterCreator={() => setModal({ type: 'characterCreator' })}
        />
      )}

      {modal?.type === 'characterCreator' && (
        <CharacterCreatorModal
          initialName={ranch.rancherName}
          initialAvatar={ranch.avatar ?? createDefaultAvatar(ranch.avatarGender)}
          confirmLabel="Сохранить образ"
          onSave={(name, avatar) => {
            mutateRanch((s, bus) => {
              s.rancherName = name.trim() || s.rancherName;
              s.avatar = avatar;
              s.avatarGender = avatar.gender;
              bus.onSound('levelUp');
              bus.onToast('Новый образ персонажа сохранён!', 'gold');
            });
            setModal(null);
          }}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'academy' && (
        <AcademyModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onUpgradeLesson={(lessonId) =>
            mutateRanch((s, bus) => {
              const l = ACADEMY_LESSONS.find((x) => x.id === lessonId);
              if (!l) return;
              const cur = s.academyLessons?.[lessonId] ?? 0;
              if (cur >= l.maxLevel) return;
              const cost = Math.round(l.baseCoinCost * (1 + cur * 0.65));
              if (s.resources.coins < cost) { bus.onToast('Не хватает монет!', 'danger'); return; }
              s.resources.coins -= cost;
              if (!s.academyLessons) s.academyLessons = {};
              s.academyLessons[lessonId] = cur + 1;
              if (lessonId === 'athlete') { s.resources.maxEnergy += 1; s.resources.energy += 1; }
              grantXp(s, 35, bus);
              bus.onSound('levelUp');
              bus.onToast(`Урок «${l.name}» ур. ${cur + 1} изучен!`, 'gold');
            })
          }
        />
      )}

      {modal?.type === 'buildingStyle' && (() => {
        const ent = ranch.entities.find((e) => e.id === modal.entityId);
        if (!ent) return null;
        return (
          <BuildingStyleModal
            ranch={ranch}
            entity={ent}
            onClose={() => setModal(null)}
            onApplySkin={(skinId) =>
              mutateRanch((s, bus) => {
                const sk = BUILDING_SKINS.find((x) => x.id === skinId);
                if (!sk) return;
                if (sk.coinCost > 0 && s.resources.coins < sk.coinCost) {
                  bus.onToast('Не хватает монет!', 'danger');
                  return;
                }
                if (sk.coinCost > 0) s.resources.coins -= sk.coinCost;
                const t = s.entities.find((e) => e.id === ent.id);
                if (t) t.skinId = skinId;
                if (!s.buildingSkins) s.buildingSkins = {};
                s.buildingSkins[ent.kind] = skinId;
                bus.onSound('buildComplete');
                bus.onToast(`Облик обновлён: ${sk.name}!`, 'gold');
              })
            }
          />
        );
      })()}

      {modal?.type === 'locationMap' && (
        <LocationMapModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onTravel={handleSwitchLocation}
        />
      )}

      {modal?.type === 'postOffice' && (
        <PostOfficeModal
          ranch={ranch}
          neighbors={allNeighbors}
          onClose={() => setModal(null)}
          onClaimGift={(giftId) =>
            mutateRanch((s, bus) => {
              const idx = s.pendingGifts.findIndex((g) => g.id === giftId);
              if (idx === -1) return;
              const [g] = s.pendingGifts.splice(idx, 1);
              if (g.itemKind === 'material' && g.itemId) s.materials[g.itemId] = (s.materials[g.itemId] ?? 0) + g.amount;
              else if (g.itemKind === 'food') s.resources.food += g.amount;
              else if (g.itemKind === 'wood') s.resources.wood += g.amount;
              else if (g.itemKind === 'energy') s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + g.amount);
              else if (g.itemKind === 'coin') s.resources.coins += g.amount;
              else if (g.itemKind === 'collection' && g.itemId) s.collections[g.itemId] = (s.collections[g.itemId] ?? 0) + g.amount;
              bus.onSound('coin');
              bus.onToast(`Подарок принят: ${g.label}!`, 'green');
            })
          }
          onClaimAllGifts={() =>
            mutateRanch((s, bus) => {
              const count = s.pendingGifts.length;
              if (count === 0) return;
              for (const g of s.pendingGifts) {
                if (g.itemKind === 'material' && g.itemId) s.materials[g.itemId] = (s.materials[g.itemId] ?? 0) + g.amount;
                else if (g.itemKind === 'food') s.resources.food += g.amount;
                else if (g.itemKind === 'wood') s.resources.wood += g.amount;
                else if (g.itemKind === 'energy') s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + g.amount);
                else if (g.itemKind === 'coin') s.resources.coins += g.amount;
                else if (g.itemKind === 'collection' && g.itemId) s.collections[g.itemId] = (s.collections[g.itemId] ?? 0) + g.amount;
              }
              s.pendingGifts = [];
              bus.onSound('levelUp');
              bus.onToast(`Принято всех подарков: ${count}!`, 'gold');
            })
          }
          onSendGiftToMany={(uids, itemKind, itemId, label) => {
            mutateRanch((s, bus) => {
              const stamps = s.stamps ?? 5;
              const sent = Math.min(uids.length, stamps);
              if (sent < 1) {
                bus.onToast('Не хватает почтовых марок!', 'danger');
                return;
              }
              s.stamps = stamps - sent;
              s.resources.reputation += sent;
              s.resources.coins += sent * 40;
              addStat(s, 'coinsEarned', sent * 40);
              grantXp(s, sent * 10, bus);
              bus.onSound('coin');
              bus.onToast(`Отправлено посылок: ${sent} («${label}»)! +${sent * 40} монет, +${sent} репутация!`, 'gold');
            });
            if (isCloudConfigured && ranch) {
              for (const targetUid of uids) {
                if (targetUid.startsWith('npc_')) continue;
                sendFriendInboxAction(targetUid, ranch.uid, ranch.rancherName, 'gift', {
                  itemKind,
                  itemId,
                  amount: itemKind === 'energy' ? 3 : itemKind === 'food' ? 15 : 1,
                  label,
                });
              }
            }
          }}
          onRequestStamps={() =>
            mutateRanch((s, bus) => {
              s.stamps = (s.stamps ?? 0) + 3;
              bus.onSound('xp');
              bus.onToast('Соседи прислали +3 почтовые марки!', 'green');
            })
          }
        />
      )}

      {modal?.type === 'landOffice' && (
        <LandOfficeModal
          ranch={ranch}
          initialTab={modal.initialTab ?? 'expand'}
          onClose={() => setModal(null)}
          onExpand={() => mutateRanch((s, bus) => expandTerritory(s, bus))}
          onTravel={handleSwitchLocation}
        />
      )}

      {modal?.type === 'sheriff' && (
        <SheriffModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onUpgradePatrol={() =>
            mutateRanch((s, bus) => {
              const lvl = s.sheriffLevel ?? 1;
              if (lvl >= 3) return;
              const cost = 400 * lvl;
              if (s.resources.coins < cost) {
                bus.onToast('Не хватает монет!', 'danger');
                return;
              }
              s.resources.coins -= cost;
              s.sheriffLevel = lvl + 1;
              grantXp(s, 50, bus);
              bus.onSound('levelUp');
              bus.onToast(`Патруль шерифа улучшен до ур. ${s.sheriffLevel}!`, 'gold');
            })
          }
          onClaimBounty={(bountyId, target, coins, bucks) =>
            mutateRanch((s, bus) => {
              const chased = (s.stats.predatorsChased ?? 0) + (s.banditsDefeated ?? 0);
              if (chased < target) return;
              if (!s.claimedBounties) s.claimedBounties = [];
              if (s.claimedBounties.includes(bountyId)) return;
              s.claimedBounties.push(bountyId);
              s.resources.coins += coins;
              s.resources.bucks += bucks;
              addStat(s, 'coinsEarned', coins);
              grantXp(s, 60, bus);
              bus.onSound('levelUp');
              bus.onToast(`Награда шерифа: +${coins} монет и +${bucks} баксов!`, 'gold');
            })
          }
        />
      )}

      {modal?.type === 'zooShop' && (
        <ZooShopModal
          ranch={ranch}
          now={now}
          onClose={() => setModal(null)}
          onFeedAll={() =>
            mutateRanch((s, bus) => {
              const nowTs = Date.now();
              let fed = 0;
              let totalCoins = 0;
              let totalFood = 0;
              for (const a of s.entities) {
                if (a.type !== 'animal') continue;
                const def = ANIMAL_BY_ID[a.kind];
                if (!def) continue;
                if (!(a.needsFeed || nowTs >= (a.readyAt ?? 0))) continue;
                if (s.resources.energy < 1) break;
                s.resources.energy -= 1;
                a.fedCount = (a.fedCount ?? 0) + 1;
                if (a.fedCount >= def.feedsToAdult) a.stage = 'adult';
                a.lastFedAt = nowTs;
                a.needsFeed = false;
                a.readyAt = nowTs + Math.max(20, Math.round(def.feedSecClassic * SPEED_CONFIG[s.speedMode].timeMult)) * 1000;
                const coins = Math.round(def.coinYield * 1.2);
                s.resources.coins += coins;
                s.resources.food += def.foodYield;
                totalCoins += coins;
                totalFood += def.foodYield;
                addStat(s, 'animalsFed', 1);
                fed += 1;
              }
              if (fed > 0) {
                addStat(s, 'coinsEarned', totalCoins);
                grantXp(s, fed * 4, bus);
                bus.onSound('harvest');
                bus.onToast(`Покормлено животных: ${fed}! +${totalCoins}🪙, +${totalFood} еды!`, 'green');
                evaluateQuests(s, bus);
              } else {
                bus.onToast('Нужна энергия или все животные сыты!', 'info');
              }
            })
          }
          onOpenAnimalShop={() => setModal({ type: 'market', tab: 'animals' })}
        />
      )}

      {modal?.type === 'sheepFarm' && (
        <SheepFarmModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onUpgradePen={() =>
            mutateRanch((s, bus) => {
              const lvl = s.sheepFarmLevel ?? 1;
              if (lvl >= 3) return;
              const cost = 550 * lvl;
              if (s.resources.coins < cost) {
                bus.onToast('Не хватает монет!', 'danger');
                return;
              }
              s.resources.coins -= cost;
              s.sheepFarmLevel = lvl + 1;
              grantXp(s, 45, bus);
              bus.onSound('buildComplete');
              bus.onToast(`Овчарня расширена до ур. ${s.sheepFarmLevel}!`, 'gold');
            })
          }
          onShearAll={() =>
            mutateRanch((s, bus) => {
              if (s.resources.energy < 2) {
                bus.onToast('Нужно 2⚡ энергии!', 'danger');
                return;
              }
              s.resources.energy -= 2;
              const lvl = s.sheepFarmLevel ?? 1;
              const sheepCount = s.entities.filter((e) => e.type === 'animal' && e.kind === 'sheep').length;
              const coins = Math.max(1, sheepCount) * 45 + lvl * 35;
              s.resources.coins += coins;
              s.resources.food += 6 * lvl;
              addStat(s, 'coinsEarned', coins);
              addStat(s, 'animalsFed', Math.max(1, sheepCount));
              grantXp(s, 22 * lvl, bus);
              bus.onSound('sheep');
              bus.onToast(`Стрижка завершена! +${coins} монет, +${6 * lvl} еды!`, 'green');
              evaluateQuests(s, bus);
            })
          }
        />
      )}

      {modal?.type === 'greenhouse' && (
        <GreenhouseModal
          ranch={ranch}
          now={now}
          onClose={() => setModal(null)}
          onUpgrade={() =>
            mutateRanch((s, bus) => {
              const lvl = s.greenhouseLevel ?? 1;
              if (lvl >= 3) return;
              const cost = 650 * lvl;
              if (s.resources.coins < cost) {
                bus.onToast('Не хватает монет!', 'danger');
                return;
              }
              s.resources.coins -= cost;
              s.greenhouseLevel = lvl + 1;
              grantXp(s, 55, bus);
              bus.onSound('buildComplete');
              bus.onToast(`Теплица улучшена до ур. ${s.greenhouseLevel}!`, 'gold');
            })
          }
          onPlantSlot={(slotIdx, cropId) =>
            mutateRanch((s, bus) => {
              const crop = CROP_BY_ID[cropId];
              if (!crop || s.resources.coins < crop.seedCost) return;
              if (!s.greenhouseSlots) {
                s.greenhouseSlots = [
                  { cropId: null, plantedAt: 0 },
                  { cropId: null, plantedAt: 0 },
                  { cropId: null, plantedAt: 0 },
                  { cropId: null, plantedAt: 0 },
                ];
              }
              if (s.greenhouseSlots[slotIdx]?.cropId) return;
              s.resources.coins -= crop.seedCost;
              s.greenhouseSlots[slotIdx] = { cropId, plantedAt: Date.now() };
              addStat(s, 'cropsPlanted', 1);
              grantXp(s, 4, bus);
              bus.onSound('plant');
              bus.onToast(`В теплице посажено: ${crop.name}!`, 'green');
            })
          }
          onHarvestSlot={(slotIdx) =>
            mutateRanch((s, bus) => {
              const slot = s.greenhouseSlots?.[slotIdx];
              if (!slot?.cropId) return;
              const crop = CROP_BY_ID[slot.cropId];
              if (!crop) return;
              s.greenhouseSlots![slotIdx] = { cropId: null, plantedAt: 0 };
              s.resources.coins += crop.coinYield;
              s.resources.food += crop.foodYield;
              s.inventory[`crop_${crop.id}`] = (s.inventory[`crop_${crop.id}`] ?? 0) + 1;
              addStat(s, 'harvests', 1);
              addStat(s, 'coinsEarned', crop.coinYield);
              grantXp(s, crop.xpYield + 4, bus);
              bus.onSound('harvest');
              bus.onToast(`Собрано в теплице: ${crop.name}! +${crop.coinYield}🪙, +${crop.foodYield} еды!`, 'gold');
              evaluateQuests(s, bus);
            })
          }
        />
      )}

      {modal?.type === 'shed' && (
        <ShedModal
          ranch={ranch}
          title={modal.title}
          onClose={() => setModal(null)}
          onCraftMaterial={(matId, woodCost, coinCost) =>
            mutateRanch((s, bus) => {
              const mat = MATERIAL_BY_ID[matId];
              if (!mat) return;
              if (s.resources.wood < woodCost || s.resources.coins < coinCost) {
                bus.onToast('Не хватает дров или монет!', 'danger');
                return;
              }
              s.resources.wood -= woodCost;
              s.resources.coins -= coinCost;
              s.materials[matId] = (s.materials[matId] ?? 0) + 1;
              grantXp(s, 14, bus);
              bus.onSound('hammer');
              bus.onToast(`Смастерено: ${mat.name} ×1!`, 'green');
            })
          }
          onOpenStorage={() => setModal({ type: 'storage', tab: 'storage' })}
        />
      )}

      {modal?.type === 'rangerLodge' && (
        <RangerLodgeModal
          ranch={ranch}
          now={now}
          onClose={() => setModal(null)}
          onSetTrap={(animalId, foodCost, woodCost, waitSec) =>
            mutateRanch((s, bus) => {
              if (s.trapActive) return;
              if (s.resources.food < foodCost || s.resources.wood < woodCost) {
                bus.onToast('Не хватает еды или дров для приманки!', 'danger');
                return;
              }
              s.resources.food -= foodCost;
              s.resources.wood -= woodCost;
              s.trapActive = { animalId, readyAt: Date.now() + waitSec * 1000 };
              bus.onSound('click');
              bus.onToast(`Ловушка заряжена! Зверь придёт через ${waitSec} с.`, 'green');
            })
          }
          onClaimTrap={() =>
            mutateRanch((s, bus) => {
              if (!s.trapActive || Date.now() < s.trapActive.readyAt) return;
              const aid = s.trapActive.animalId;
              s.trapActive = null;
              s.trapTamedCount = (s.trapTamedCount ?? 0) + 1;
              if (aid === 'fox') { s.materials.nails = (s.materials.nails ?? 0) + 2; s.resources.coins += 120; }
              else if (aid === 'boar_wild') { s.materials.planks = (s.materials.planks ?? 0) + 2; s.resources.coins += 180; }
              else if (aid === 'deer') { s.materials.shingles = (s.materials.shingles ?? 0) + 2; s.resources.coins += 260; }
              else { s.materials.bricks = (s.materials.bricks ?? 0) + 2; s.resources.bucks += 1; }
              grantXp(s, 45, bus);
              bus.onSound('levelUp');
              bus.onToast('Зверь приручен! Стройматериалы добавлены на склад!', 'gold');
            })
          }
        />
      )}

      {modal?.type === 'santaHouse' && (
        <SantaHouseModal
          ranch={ranch}
          onClose={() => setModal(null)}
          onHangStocking={() =>
            mutateRanch((s, bus) => {
              if (s.resources.coins < 150) {
                bus.onToast('Нужно 150 монет!', 'danger');
                return;
              }
              s.resources.coins -= 150;
              const next = (s.santaStockings ?? 0) + 1;
              if (next >= 5) {
                s.santaStockings = 0;
                s.resources.bucks += 2;
                s.resources.coins += 600;
                addStat(s, 'coinsEarned', 600);
                grantXp(s, 95, bus);
                bus.onSound('levelUp');
                bus.onToast('Все 5 новогодних носочков заполнены! +2 агробакса и +600 монет!', 'gold');
              } else {
                s.santaStockings = next;
                grantXp(s, 20, bus);
                bus.onSound('xp');
                bus.onToast(`Носочек повешен (${next}/5)!`, 'green');
              }
            })
          }
          onCraftWinterGift={(giftId, foodCost, coinCost) =>
            mutateRanch((s, bus) => {
              if (s.resources.food < foodCost || s.resources.coins < coinCost) {
                bus.onToast('Не хватает еды или монет!', 'danger');
                return;
              }
              s.resources.food -= foodCost;
              s.resources.coins -= coinCost;
              if (giftId === 'reindeer_feed') {
                s.resources.energy = Math.min(s.resources.maxEnergy + 20, s.resources.energy + 2);
                grantXp(s, 35, bus);
                bus.onToast('Корм для оленя готов: +2⚡ и +35 XP!', 'green');
              } else if (giftId === 'xmas_gift') {
                const m1 = maybeDropMaterial(7, 7, 1.0);
                const m2 = maybeDropMaterial(7, 7, 1.0);
                if (m1?.itemId) s.materials[m1.itemId] = (s.materials[m1.itemId] ?? 0) + 1;
                if (m2?.itemId) s.materials[m2.itemId] = (s.materials[m2.itemId] ?? 0) + 1;
                grantXp(s, 60, bus);
                bus.onToast('Новогодний подарок: +2 стройматериала и +60 XP!', 'gold');
              } else {
                if ((s.santaStockings ?? 0) % 2 === 0) s.resources.bucks += 1;
                grantXp(s, 45, bus);
                bus.onToast('Волшебный снежок создан: +45 XP!', 'gold');
              }
              bus.onSound('levelUp');
            })
          }
        />
      )}

      {modal?.type === 'invite' && (
        <InviteNeighborModal
          myUid={ranch.uid}
          onClose={() => setModal(null)}
          onAddFriend={async (code) => {
            if (code === ranch.uid) {
              pushToast('Это твой собственный код ранчо!', 'info');
              return;
            }
            if (isCloudConfigured) {
              const prof = await fetchFriendRanch(code);
              if (prof) {
                setFriendProfiles((prev) => (prev.some((f) => f.uid === prof.uid) ? prev : [...prev, prof]));
                mutateRanch((s) => {
                  if (!s.friendUids.includes(code)) s.friendUids.push(code);
                });
                pushToast(`Сосед добавлен: ${prof.name}!`, 'green');
                return;
              }
              pushToast('Ранчо с таким кодом не найдено в облаке.', 'danger');
            } else {
              pushToast('Для онлайн-друзей подключи проект Firebase в настройках окружения.', 'info');
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
