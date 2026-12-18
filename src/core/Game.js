import { BattleReport } from "../systems/BattleReport.js";
import { drawRune } from "../systems/RuneDash.js";
import { drawWave } from "../systems/CrownWave.js";
import { drawCrypt, cryptHud, drawAdventure, drawRanks, adventureHud } from "../systems/AdventureArt.js";
import { SpellTable, drawOffer } from "../systems/SpellTable.js";
import { drawSpell, spellMeter } from "../systems/SpellArt.js";
import { Combat } from "../systems/Combat.js";
import { finishVisit } from "../systems/Hearth.js";
import { beginAwakening } from "../systems/Awakening.js";
import { SecretVault } from "../systems/SecretVault.js";
import { BiomeFront } from "../systems/BiomeFront.js";
import { Breakables } from "../systems/Breakables.js";
import { KingdomJourney, drawJourney, drawObjective } from "../systems/KingdomJourney.js";
import { chapters } from "../config/ShatteredKingdom.js";
import { reportAction, storyReport } from "../systems/CampaignHall.js";
import { beginDraft,waitingForPartner,hostReady,hostDraftStatus } from "../systems/DuoDraft.js";
import { drawGate } from "../systems/Extraction.js";
import { drawGuest } from "../systems/Coop.js";
import { SquadExpedition } from "../systems/SquadExpedition.js";
import { squadRoster } from "../systems/ExpeditionRoster.js";
import { WildHunt,huntArt } from "../systems/WildHunt.js";
import { Footing,enemyFooting } from "../systems/Footing.js";
import { KingdomDefense } from "../systems/KingdomDefense.js";
import { drawDefense } from "../systems/DefenseView.js";
import { BeaconRun, readBeaconInvite } from "../systems/BeaconRun.js";
import { drawBeacons, drawBeaconHud, drawFireflies } from "../systems/BeaconArt.js";
import { applyKingdom } from "../systems/Kingdom.js";
import { copyChallenge, readChallenge } from "../systems/NightmareChallenge.js";
import { PatrolSurface } from "./PatrolSurface.js";
import { visitSite } from "../assets/patrol/Landmarks.js";
import { TrailLoot } from "../systems/pickups/TrailLoot.js";
import { CoinPickup } from "../entities/CoinPickup.js";
import { Camera } from "./Camera.js";
import { Input } from "./Input.js";
import { isOffScreen } from "./MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { GameIdentity } from "../config/GameIdentity.js";
import { XPGem } from "../entities/XPGem.js";
import { Player } from "../entities/Player.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";
import { CollisionSystem } from "../systems/CollisionSystem.js";
import { MenuSystem } from "../systems/MenuSystem.js";
import { Renderer } from "../systems/Renderer.js";
import { Spawner } from "../systems/Spawner.js";
import { UISystem } from "../systems/UISystem.js";
import { PassiveSystem } from "../systems/PassiveSystem.js";
import { UpgradeSystem } from "../systems/UpgradeSystem.js";
import { WeaponSystem } from "../systems/WeaponSystem.js";
import { ChestRewardSystem } from "../systems/ChestRewardSystem.js";
import { TraitSystem } from "../systems/TraitSystem.js";
import { SynergySystem } from "../systems/SynergySystem.js";
import { BuildFamilySystem } from "../systems/BuildFamilySystem.js";
import { createBuildFamilyEffectState } from "../systems/BuildFamilyEffects.js";
import { HazardSystem } from "../systems/HazardSystem.js";
import { ChestDropSystem } from "../systems/ChestDropSystem.js";
import { BuildEvolutionSystem } from "../systems/BuildEvolutionSystem.js";
import { MagnetSystem } from "../systems/MagnetSystem.js";
import { BossRewardSystem } from "../systems/BossRewardSystem.js";
import { LegendaryRelicSystem } from "../systems/LegendaryRelicSystem.js";
import { ClanReputationSystem } from "../systems/ClanReputationSystem.js";
import { SaveSystem } from "../systems/SaveSystem.js";
import { MetaUpgradeSystem } from "../systems/MetaUpgradeSystem.js";
import { ShopSystem } from "../systems/ShopSystem.js";
import { PauseMenuSystem } from "../systems/PauseMenuSystem.js";
import { applyCharacterToRun } from "../systems/CharacterBonusSystem.js";
import { DEFAULT_CHARACTER_ID, getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { WorldMap } from "../systems/WorldMap.js";
import { resolveCourtyardActors } from "../systems/CourtyardNavigation.js";
import { FeedbackSystem } from "../systems/FeedbackSystem.js";
import { ProjectilePool } from "../systems/ProjectilePool.js";
import { removeDeadInPlace } from "./EntityCleanup.js";
import { BiomeAmbienceSystem } from "../systems/BiomeAmbienceSystem.js";
import { DebugChatSystem } from "../systems/DebugChatSystem.js";
import { LeaderboardSystem, MIN_SURVIVAL_TIME } from "../systems/LeaderboardSystem.js";
import { applyGodModeToPlayer } from "../debug/GodMode.js";
import { isDebugEnabled } from "../debug/debugEnabled.js";
import { getTimeForLateGameBiomeIndex, getTimeForNextLateGameBiome } from "../config/LateGameBiomeDefinitions.js";
import { PatrolLoading } from "../systems/PatrolLoading.js";
import { prepareCourtyard, warmPatrolImages } from "../assets/patrol/PatrolImages.js";
import { getWaveForTime } from "../config/WaveDefinitions.js";
import { getWorldForWave } from "../config/WorldDefinitions.js";
import { applyMerchantOffer } from "../config/MerchantOfferDefinitions.js";
import {
  applyShrineBlessing,
  updateShrineBlessingTimers,
} from "../config/ShrineBlessingDefinitions.js";
import {
  applyClanEncounterChoice,
  updateClanEncounterModifiers,
} from "../systems/ClanEncounterEffects.js";
import { QuestSystem } from "../systems/QuestSystem.js";
import { MetaCurrencySystem } from "../systems/MetaCurrencySystem.js";
import { PermanentUpgradeSystem } from "../systems/PermanentUpgradeSystem.js";
import { TrophyHallSystem } from "../systems/TrophyHallSystem.js";
import { RelicCollectionSystem } from "../systems/RelicCollectionSystem.js";
import { RunResultsSystem } from "../systems/RunResultsSystem.js";
import { MetaQuestBoardSystem } from "../systems/MetaQuestBoardSystem.js";
import { WarriorsDenSystem } from "../systems/WarriorsDenSystem.js";
import { ClanRewardSystem } from "../systems/ClanRewardSystem.js";
import { RescuedCatSystem } from "../systems/RescuedCatSystem.js";
import { DiscoveryJournalSystem } from "../systems/DiscoveryJournalSystem.js";
import { WorldBossJournalSystem } from "../systems/WorldBossJournalSystem.js";
import { WorldBossSystem } from "../systems/WorldBossSystem.js";
import { POISystem } from "../systems/POISystem.js";
import { SubBiomeSystem } from "../systems/SubBiomeSystem.js";
import { AmbientLifeSystem } from "../systems/AmbientLifeSystem.js";
import { PlayableCatSystem } from "../systems/PlayableCatSystem.js";
import { createDefaultRunTracker } from "../systems/CampSaveData.js";
import { createDefaultRunModifiers, syncPlayerStatsFromRunModifiers } from "../systems/RunModifierSync.js";
import { WorldSimulationSystem } from "../systems/WorldSimulationSystem.js";
import { RunMilestoneSystem } from "../systems/RunMilestoneSystem.js";
import { getBalanceDebugSnapshot } from "../config/RunBalanceDefinitions.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.width = GameConfig.resolution.width;
    this.height = GameConfig.resolution.height;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.surface = new PatrolSurface(canvas);
    this.lastTime = 0;
    this.fps = 0;
    this.frameCount = 0;
    this.frameSeconds = 0;
    this.running = false;
    this.state = "menu";

    this.saveSystem = new SaveSystem();
    this.saveData = this.saveSystem.load();
    this.metaUpgradeSystem = new MetaUpgradeSystem();
    this.clanReputationSystem = new ClanReputationSystem();
    this.clanReputationSystem.bindSaveData(this.saveData);
    this.questSystem = new QuestSystem(this);
    this.questSystem.bindSaveData(this.saveData);
    this.metaCurrencySystem = new MetaCurrencySystem();
    this.metaCurrencySystem.bindSaveData(this.saveData);
    this.permanentUpgradeSystem = new PermanentUpgradeSystem(this.metaCurrencySystem);
    this.trophyHallSystem = new TrophyHallSystem();
    this.relicCollectionSystem = new RelicCollectionSystem();
    this.metaQuestBoard = new MetaQuestBoardSystem(this.metaCurrencySystem);
    this.runResultsSystem = new RunResultsSystem(this.metaCurrencySystem, this.relicCollectionSystem);
    this.clanRewardSystem = new ClanRewardSystem(this.metaCurrencySystem);
    this.rescuedCatSystem = new RescuedCatSystem();
    this.discoveryJournalSystem = new DiscoveryJournalSystem();
    this.discoveryJournalSystem.bindSaveData(this.saveData);
    this.worldBossJournalSystem = new WorldBossJournalSystem();
    this.worldBossJournalSystem.bindSaveData(this.saveData);
    this.worldBossSystem = new WorldBossSystem(this.worldBossJournalSystem);
    this.poiSystem = new POISystem(this.discoveryJournalSystem);
    this.subBiomeSystem = new SubBiomeSystem();
    this.ambientLife = new AmbientLifeSystem();
    this.worldSimulation = new WorldSimulationSystem(this.width, this.height);
    this.runMilestones = new RunMilestoneSystem();
    this.playableCatSystem = new PlayableCatSystem();
    this.warriorsDen = new WarriorsDenSystem(this.context, this.width, this.height);
    this.warriorsDenReturnTo = "menu";

    this.input = new Input(canvas);
    this.camera = new Camera(this.width, this.height);
    this.renderer = new Renderer(this.context, this.width, this.height);
    this.menu = new MenuSystem(this.context, this.width, this.height);
    this.shop = new ShopSystem(this.context, this.width, this.height);
    this.pauseMenu = new PauseMenuSystem(this.context, this.width, this.height);
    this.ui = new UISystem(this.context, this.width, this.height);
    if (this.input.isTouchEnabled()) {
      this.ui.useTouchLayout();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) this.openPause();
      });
    }
    this.worldMap = new WorldMap();
    this.biomeAmbience = new BiomeAmbienceSystem(this.width, this.height);
    this.biomeTransition = { time: 0, duration: 1, fill: "#141820" };
    this.cachedRenderWorld = null;
    this.cachedRenderWorldId = "";
    this.bossActive = false;
    this.debugEnabled = isDebugEnabled();
    this.debugChat = new DebugChatSystem(this.context, this.width, this.height, this.debugEnabled && !this.input.isTouchEnabled());
    this.godMode = false;
    this.nightmare = false;
    this.timeScale = 1;
    this.hitStopTime = 0;
    this.feedback = new FeedbackSystem(this);
    this.projectilePool = new ProjectilePool();
    this.runSummary = null;

    this.leaderboard = new LeaderboardSystem();
    this.leaderboardView = this.createLeaderboardView();
    this.nameCaptureHandler = null;
    this.resetRun();
    const challenge = readChallenge(window.location.search);
    this.challengeTarget = challenge?.target ?? null;
    const invite = readBeaconInvite(window.location.search);
    const mode = new URLSearchParams(window.location.search).get("mode");
    if ((mode==="defense" || mode==="endless") && !challenge && !invite) {
      this.menu.navigate("defense", this);
      this.menu.defense.endless = mode==="endless";
    }
    if (invite) {
      this.menu.beacon.invite = invite;
      this.menu.navigate("beacon", this);
    }
    if (challenge) {
      this.warriorsDen.nightmare = true;
      this.enterDen();
    }
  }

  async initialize() {
    await this.worldMap.load();
  }

  start() {
    this.running = true;
    // On phones give a direct trip to town priority over the courtyard.
    // Entering the Den or requesting a patrol always starts loading at once.
    if (this.input.isTouchEnabled() && this.state==="menu") {
      const warm = () => setTimeout(async () => {
        if (this.menu.page === "defense") return;
        const { town } = this.menu;
        if (this.menu.page==="town" || this.menu.page==="kingdom") {
          await Promise.allSettled([town.art?.decode?.(), town.projectArt?.decode?.()]);
        }
        prepareCourtyard();
      }, 1250);
      const title = this.menu.background;
      if (title.complete) warm();
      else title.addEventListener("load", warm, { once: true });
    } else prepareCourtyard();
    this.lastTime = performance.now();
    requestAnimationFrame((time) => this.loop(time));
  }

  loop(currentTime) {
    if (!this.running) {
      return;
    }

    try {
      const elapsed = Math.max(0, currentTime - this.lastTime);
      this.lastTime = currentTime;
      this.surface.sample(elapsed, this.state === "playing" || this.state === "subBiome");
      this.updateFPS(elapsed / 1000);
      const deltaTime = Math.min(elapsed / 1000, 0.1);
      if(this.coop && !this.coop.started) {
        if(this.coop.guest)drawGuest(this.coop);
        this.input.endFrame();
        requestAnimationFrame(time=>this.loop(time));
        return;
      }
      if (!this.pendingPatrol && !(this.entrance && this.state==="playing")) this.handleAudioControls();

      if (this.pendingPatrol) {
        this.pendingPatrol.update(this);
      } else if(this.state==="spellcraft"){
        this.spellTable.update(this,deltaTime);
      } else if(this.state==="crossroads"){
        this.combat.roads.menu(this,deltaTime);
      } else if (this.state==="vault") {
        this.vault.update(this,deltaTime);
      } else if (this.entrance?.play(this,deltaTime)) {
        // Freeze combat, including attack warnings, for the entire entrance.
      } else if (this.defense) {
        this.defense.update(this, deltaTime);
      } else if (this.state === "menu") {
        this.updateMenu(deltaTime);
      } else if (this.state === "shop") {
        this.updateShop();
      } else if (this.state === "warriorsDen") {
        this.updateWarriorsDen(deltaTime);
      } else if(this.rematch&&(this.state==="paused"||this.state==="gameOver")){
        this.rematch.menu(this);
      } else if (this.state === "gameOver") {
        this.updateGameOver(deltaTime);
      } else if (this.state === "levelUp") {
        this.updateLevelUp(deltaTime);
      } else if (this.state === "chestReward") {
        this.updateChestReward(deltaTime);
      } else if (this.state === "merchantShop") {
        this.updateMerchantShop(deltaTime);
      } else if (this.state === "shrineChoice") {
        this.updateShrineChoice(deltaTime);
      } else if (this.state === "clanEncounter") {
        this.updateClanEncounter(deltaTime);
      } else if (this.state === "rescueChoice") {
        this.updateRescueChoice(deltaTime);
      } else if (this.state === "paused") {
        this.updatePaused();
      } else if (this.state === "subBiome") {
        this.updateSubBiome(deltaTime);
      } else {
        this.update(deltaTime);
      }

      if(this.entrance?.boss.isDead)this.entrance=null;
      const presenting=this.entrance && this.state==="playing" && !this.pendingPatrol;
      this.input.syncTouchState(this.pendingPatrol ? "loading" : presenting ? "entrance" : this.state, this.state==="warriorsDen" ? this.warriorsDen.activeTab :
        this.state==="paused" ? this.pauseMenu.page : this.menu.page);
      if(presenting){
        this.surface.show(false);
        this.entrance.draw(this);
      }else this.render();
      this.feedback.syncMusic(this.state);
    } catch (error) {
      console.error(error);
      this.running = false;
      showRuntimeError(error);
    }

    this.input.endFrame();

    requestAnimationFrame((time) => this.loop(time));
  }

  handleAudioControls() {
    if (this.state === "defenseBuild" || this.state==="vault" || this.state==="crossroads" || this.state==="spellcraft") return;
    if (this.ui.mobile && !["menu","warriorsDen","shop","paused"].includes(this.state)) return;
    this.ui.handleVolumeSlider(this.input, this.feedback.getVolume(), (volume) => {
      this.feedback.setVolume(volume);
    });

    if (this.ui.consumeMuteClick(this.input)) {
      this.feedback.toggleMute();
    }
  }

  updateMenu(deltaTime) {
    this.feedback.ensureAudio();

    const action = this.menu.update(this.input, this, deltaTime);
    if (!action) return;
    if(action==="rematch"){
      const practice=this.menu.town.district.practice;
      this.pendingPatrol=new PatrolLoading(this,practice.hard);
      this.pendingPatrol.rematch=practice;
      return;
    }
    if (action === "story") {
      this.requestChapter(this.menu.campaign.selected);
      return;
    }
    if (action === "defend") {
      this.pendingPatrol = new PatrolLoading(this, this.menu.defense.nightmare, null, this.menu.defense.assets);
      return;
    }
    if (action === "race") {
      this.requestPatrol(this.menu.beacon.nightmare, { target: this.menu.beacon.target() });
      return;
    }
    if (action === "start") {
      this.requestPatrol(this.warriorsDen.nightmare);
      return;
    }
    this.enterDen();
    if (action === "den") return;
    if (action === "leadersDen") this.warriorsDen.selectedLeaderClanId = this.menu.clans.id;
    this.warriorsDen.directPanel = action;
    this.warriorsDen.openPanel(action,this);
  }

  enterDen() {
    warmPatrolImages();
    this.warriorsDen.reset();
    this.warriorsDenReturnTo = "menu";
    this.state = "warriorsDen";
  }

  updateWarriorsDen(deltaTime) {
    this.feedback.ensureAudio();
    this.feedback.update(deltaTime);

    const action = this.warriorsDen.update(deltaTime, this.input, this);
    if(action==="spellcraft"){
      this.spellTable=new SpellTable(this);
      return;
    }

    if (action === "startRun" || action === "expedition") {
      this.requestPatrol(this.warriorsDen.nightmare,null,action==="expedition");
      return;
    }

    if (action === "back") {
      if (this.warriorsDenReturnTo === "gameOver") {
        this.state = "gameOver";
        if (this.leaderboardView.online && !this.leaderboardView.loadError && !this.leaderboardView.submitted) this.startNameCapture();
      } else if (this.warriorsDenReturnTo === "shop") {
        this.state = "shop";
      } else {
        this.state = "menu";
        if (this.menu.page === "town") this.menu.town.enter(this);
        if (this.menu.page === "clans") this.menu.clans.id = this.warriorsDen.selectedLeaderClanId;
      }

      return;
    }

    if (action === "mainMenu") {
      this.returnToMainMenu();
    }
  }

  updateShop() {
    this.feedback.ensureAudio();

    const action = this.shop.update(this.input, this.saveData, this.metaUpgradeSystem, this.saveSystem);

    if (action === "startRun") {
      this.requestPatrol();
    }
  }

  updateGameOver(deltaTime) {
    if(this.battleReport?.update(this))return;
    if (this.campaign) return reportAction(this);
    this.updateScreenShake(deltaTime);
    this.feedback.update(deltaTime);

    const ui = this.ui;

    if (ui.challengeButton && this.input.consumeUiClick(ui.challengeButton)) {
      copyChallenge(this.runSummary);
      return;
    }

    if (ui.globalButton && this.input.consumeUiClick(ui.globalButton)) {
      this.refreshLeaderboard();
      return;
    }

    if (ui.nameButton && this.input.consumeUiClick(ui.nameButton)) {
      const view = this.leaderboardView;
      const name = window.prompt("Public name (up to 12 characters)", view.name);
      if (name !== null) view.name = this.leaderboard.sanitizeName(name);
      return;
    }

    if (ui.gameOverSubmitButton && this.input.consumeUiClick(ui.gameOverSubmitButton)) {
      this.submitLeaderboardScore();
      return;
    }

    if (ui.gameOverRestartButton && this.input.consumeUiClick(ui.gameOverRestartButton)) {
      this.stopNameCapture();
      this.requestPatrol(this.nightmare, this.beacon ? { target: this.beacon.target } : null, !!this.expedition);
      return;
    }

    if (ui.townReportButton && this.input.consumeUiClick(ui.townReportButton)) {
      this.returnToMainMenu();
      this.menu.navigate("town", this);
      return;
    }

    if (ui.gameOverMainMenuButton && this.input.consumeUiClick(ui.gameOverMainMenuButton)) {
      this.returnToMainMenu();
      return;
    }

    if (ui.gameOverDenButton && this.input.consumeUiClick(ui.gameOverDenButton)) {
      this.stopNameCapture();
      this.warriorsDen.reset();
      this.warriorsDenReturnTo = "gameOver";
      this.state = "warriorsDen";
      return;
    }
  }

  updateLevelUp(deltaTime) {
    if(waitingForPartner(this))return;
    this.ui.tickLevelUpPresentation(deltaTime);
    if(SpellTable.offer(this))return;

    if (this.levelUpChoices.length === 0) {
      this.state = "playing";
      this.processLevelUps();
      return;
    }

    this.ui.layoutUpgradeChoiceCards(this.levelUpChoices);

    if (this.upgradeSystem.canRedraw()) {
      const keep = this.ui.redrawButtons.findIndex((button,i) =>
        this.input.consumeUiClick(button) ||
        (this.input.justPressedKeys.has("KeyR") && this.input.isMouseOver(this.ui.upgradeChoiceCards[i])));
      if (keep >= 0 && this.upgradeSystem.redraw(this, keep)) return;
    }
    const keyboardChoice = this.input.getChoicePressed();
    const clickedChoice = this.ui.getClickedUpgradeChoice(this.input);
    const choiceIndex = clickedChoice >= 0 ? clickedChoice : keyboardChoice;

    if (choiceIndex >= 0 && this.levelUpChoices[choiceIndex]) {
      this.chooseUpgrade(choiceIndex);
    }
  }

  updatePaused() {
    this.syncGodMode();
    if (this.campaign?.won) return this.endRun();

    if (this.debugEnabled && this.debugChat.update(this, this.input)) {
      return;
    }

    if (this.input.wasPauseJustPressed()) {
      if (this.pauseMenu.page === "main") {
        this.resumeFromPause();
      } else {
        this.pauseMenu.page = "main";
      }

      return;
    }

    const action = this.pauseMenu.update(this.input, this, this.shop);

    if (action === "resume") {
      this.resumeFromPause();
      return;
    }

    if (action === "bureau") {
      this.pauseMenu.page = "bureau";
      return;
    }

    if (action === "profile") {
      this.pauseMenu.page = "charInfo";
      return;
    }

    if (action === "endRun") {
      this.pauseMenu.reset();
      this.endRun();
      return;
    }

    if (action === "abandon") {
      this.abandonRun();
      return;
    }

    if (action === "mainMenu") {
      this.returnToMainMenu();
    }
  }

  returnToMainMenu() {
    this.stopNameCapture();

    if (this.state === "playing" || this.state === "paused") {
      this.finalLevel = this.player.level;
      this.saveData.totalCoins += this.coins;
      this.saveSystem.save(this.saveData);
    }

    this.pauseMenu.reset();
    this.menu.navigate("main", this);
    this.resetRun();
    this.state = "menu";
  }

  openPause() {
    if ((this.state !== "playing" && this.state !== "subBiome" && this.state !== "defenseBuild") || this.player.isDead) {
      return false;
    }

    this.pauseReturnTo = this.state;
    this.pauseMenu.reset();
    this.state = "paused";
    return true;
  }

  resumeFromPause() {
    this.pauseMenu.reset();
    this.state = this.pauseReturnTo || "playing";
  }

  abandonRun() {
    this.finalLevel = this.player.level;
    this.saveData.totalCoins += this.coins;
    this.saveSystem.save(this.saveData);
    this.pauseMenu.reset();
    this.resetRun();
    this.warriorsDen.reset();
    this.warriorsDenReturnTo = "menu";
    this.state = "warriorsDen";
  }

  tryOpenPauseFromInput() {
    if (this.ui.consumePauseClick(this.input) || this.input.wasPauseJustPressed()) {
      return this.openPause();
    }

    return false;
  }

  updateChestReward(deltaTime) {
    this.feedback.update(deltaTime);
    this.chestAnimation.time += deltaTime;

    const animationConfig = GameConfig.chests.animation;
    const bundle = this.chestReward;
    const canContinue = this.chestAnimation.time >= animationConfig.revealDelay + 0.12;

    if (
      !bundle ||
      !canContinue ||
      (!this.input.wasActionJustPressed() && !this.ui.consumeChestContinueClick(this.input))
    ) {
      return;
    }

    const current = bundle.rewards[bundle.revealIndex];
    this.chestRewardSystem.applyReward(this, current);
    bundle.revealIndex += 1;

    if (bundle.revealIndex < bundle.rewards.length) {
      this.chestAnimation.time = animationConfig.revealDelay * 0.4;
      return;
    }

    this.chestReward = null;
    this.chestAnimation = null;
    this.state = "playing";
    this.processLevelUps();
  }

  updateMerchantShop(deltaTime) {
    this.feedback.update(deltaTime);

    const clicked = this.ui.getClickedMerchantChoice(this.input);
    const choice = clicked >= 0 ? clicked : this.input.getChoicePressed();
    const selected = this.merchantOffers?.[choice];
    if (selected && applyMerchantOffer(this, selected)) {
      this.questSystem?.onMerchantPurchase(selected.cost);
      selected.canAfford = false;
      selected.purchased = true;
    }

    for (const offer of this.merchantOffers ?? []) {
      if (!offer.purchased) {
        offer.canAfford = (this.coins ?? 0) >= offer.cost;
      }
    }

    if (
      this.input.wasActionJustPressed()
      || this.ui.consumeMerchantSkipClick(this.input)
    ) {
      this.closeMerchantShop();
    }
  }

  updateShrineChoice(deltaTime) {
    this.feedback.update(deltaTime);

    const choice = this.ui.getClickedShrineChoice(this.input);

    if (choice >= 0) {
      const blessing = this.shrineBlessings?.[choice];

      if (blessing) {
        applyShrineBlessing(this, blessing.id);
        this.clanReputationSystem.grantFromSource("shrineBlessing", {}, this.saveSystem);
      }

      this.closeShrineChoice();
      return;
    }

    const keyboardChoice = this.input.getChoicePressed();

    if (keyboardChoice >= 0) {
      const blessing = this.shrineBlessings?.[keyboardChoice];

      if (blessing) {
        applyShrineBlessing(this, blessing.id);
        this.clanReputationSystem.grantFromSource("shrineBlessing", {}, this.saveSystem);
      }

      this.closeShrineChoice();
      return;
    }

    if (
      this.input.wasActionJustPressed()
      || this.ui.consumeShrineSkipClick(this.input)
    ) {
      this.closeShrineChoice();
    }
  }

  closeMerchantShop() {
    const instanceId = this.merchantEventInstanceId;
    this.merchantOffers = null;
    this.merchantEventInstanceId = null;
    this.state = "playing";

    if (instanceId != null) {
      this.spawner.getRunDirector().endEventInstance(instanceId, this);
    }
  }

  closeShrineChoice() {
    const instanceId = this.shrineEventInstanceId;
    this.shrineBlessings = null;
    this.shrineEventInstanceId = null;
    this.state = "playing";

    if (this.poiShrineInstanceId != null) {
      this.poiSystem.onShrineClosed(this);
    } else if (instanceId != null) {
      this.spawner.getRunDirector().endEventInstance(instanceId, this);
    }
  }

  updateRescueChoice(deltaTime) {
    this.feedback.update(deltaTime);

    const rescueData = this.rescueEvent;
    const eventView = rescueData?.event;

    if (!eventView) {
      this.closeRescueChoice();
      return;
    }

    rescueData.dialogueTime = (rescueData.dialogueTime ?? 0) + deltaTime;
    const charsPerSecond = GameConfig.clanEncounters?.dialogueCharsPerSecond ?? 42;
    const dialogueDone = rescueData.dialogueTime * charsPerSecond >= eventView.dialogue.length;

    if (!dialogueDone) {
      return;
    }

    const choice = this.ui.getClickedRescueChoice(this.input);

    if (choice === 0) {
      this.resolveRescueChoice(true);
      return;
    }

    if (choice === 1) {
      this.resolveRescueChoice(false);
      return;
    }

    const keyboardChoice = this.input.getChoicePressed();

    if (keyboardChoice === 0) {
      this.resolveRescueChoice(true);
      return;
    }

    if (keyboardChoice === 1) {
      this.resolveRescueChoice(false);
    }
  }

  resolveRescueChoice(rescued) {
    const eventView = this.rescueEvent?.event;
    const catId = eventView?.catId;

    if (rescued && catId) {
      const unlocked = this.rescuedCatSystem.unlock(catId, this.saveData, this.saveSystem);

      if (unlocked) {
        this.feedback.spawnBurst?.(this.width / 2, this.height / 2, eventView.clanColor ?? "#ffe09a", 20);
        this.floatingLabels.push(
          new FloatingLabel(
            this.player.position.x,
            this.player.position.y - 40,
            `${eventView.cat?.name ?? "Cat"} joined the den!`,
            { color: eventView.clanColor ?? "#ffe09a", life: 2.4, velocityY: -64 },
          ),
        );
      }
    }

    this.closeRescueChoice();
  }

  closeRescueChoice() {
    const instanceId = this.rescueEventInstanceId;
    this.rescueEvent = null;
    this.rescueEventInstanceId = null;
    this.state = "playing";

    if (instanceId != null) {
      this.spawner.getRunDirector().endEventInstance(instanceId, this);
    }
  }

  updateClanEncounter(deltaTime) {
    this.feedback.update(deltaTime);

    const encounterData = this.clanEncounter;

    if (!encounterData?.encounter) {
      this.closeClanEncounter();
      return;
    }

    encounterData.dialogueTime = (encounterData.dialogueTime ?? 0) + deltaTime;
    const charsPerSecond = GameConfig.clanEncounters?.dialogueCharsPerSecond ?? 42;
    const dialogueDone =
      encounterData.dialogueTime * charsPerSecond >= encounterData.encounter.dialogue.length;

    if (dialogueDone) {
      const choice = this.ui.getClickedClanEncounterChoice(this.input);

      if (choice >= 0) {
        this.resolveClanEncounterChoice(choice);
        return;
      }

      const keyboardChoice = this.input.getChoicePressed();

      if (keyboardChoice >= 0 && keyboardChoice < encounterData.encounter.choices.length) {
        this.resolveClanEncounterChoice(keyboardChoice);
      }
    }
  }

  resolveClanEncounterChoice(choiceIndex) {
    const encounterData = this.clanEncounter;
    const encounter = encounterData?.encounter;
    const choice = encounter?.choices?.[choiceIndex];

    if (!choice) {
      return;
    }

    this.closeClanEncounter();
    const isRefuse =
      /refuse|decline|ignore/i.test(choice.id ?? "")
      || (choice.effects?.length > 0 && choice.effects.every((effect) => effect.type === "nothing"));
    this.questSystem?.onClanEncounterResolved(encounter, choice, { refused: isRefuse });
    if (!isRefuse) {
      this.runTracker.clanEncountersCompleted += 1;
    }
    applyClanEncounterChoice(this, encounter, choice);
  }

  closeClanEncounter() {
    const instanceId = this.clanEncounterEventInstanceId;
    this.clanEncounter = null;
    this.clanEncounterEventInstanceId = null;
    this.state = "playing";

    if (instanceId != null) {
      this.spawner.getRunDirector().endEventInstance(instanceId, this);
    }
  }

  updateSubBiome(deltaTime) {
    this.syncGodMode();

    if (this.tryOpenPauseFromInput()) {
      return;
    }

    this.hitStopTime = Math.max(0, this.hitStopTime - deltaTime);
    const hitStopFactor = this.hitStopTime > 0 ? 0.08 : 1;
    const step = deltaTime * this.timeScale * hitStopFactor;

    this.updateScreenShake(step);
    this.feedback.update(step);
    this.subBiomeSystem.update(deltaTime * hitStopFactor, this);

    const aim = this.input.getWorldAimDirection(this.player.position, this.camera);
    this.player.aimDirection = aim.direction;

    if (this.input.wasDashJustPressed()) {
      if(this.player.tryDash(this.input))this.expedition?.rally(this);
    }

    if (this.subBiomeSystem.phase === "active" || this.subBiomeSystem.phase === "portal") {
      const underground=this.subBiomeSystem.underground;
      const undergroundDash=this.player.dashDuration>0?{...this.player.position}:null;
      const wasDashing=!!undergroundDash,skillReady=this.weaponSystem.hero.remaining<=0;
      if(!this.player.downed)this.footing.update(this,step);
      if (this.state==="gameOver") return;
      if(!this.player.downed)this.player.update(step, this.input, this);
      if(!this.player.downed)this.player.updateFeel(step, this.feedback);
      this.resolveCourtyardActors();

      if (this.input.justPressedKeys.has("KeyE") || (!this.ui.mobile && this.input.consumeUiClick(this.ui.skillButton))) {
        if(!this.player.downed)this.weaponSystem.hero.cast(this, true);
      }

      if (this.input.consumeManualShootClick()) {
        if(!this.player.downed)this.weaponSystem.fireManualInkFlick(this, this.player.aimDirection);
      }


      if(underground){
        this.subBiomeSystem.clampPlayerToArena(this.player);
        this.camera.snapTo(this.subBiomeSystem.arenaCenter);
      }else this.camera.follow(this.player.position, step);

      for (const enemy of this.enemies) {
        enemy.update(step, this.player, this,enemyFooting);
      }

      this.resolveCourtyardActors(step);
      this.expedition?.update(this,step);
    if(this.state==="gameOver")return;
      this.traitSystem.update(step, this);
      this.synergySystem.update(step);
      this.buildEvolutionSystem?.update(step, this);

      for (const projectile of this.projectiles) {
        projectile.update(step);

        if (projectile.alive && isOffScreen(projectile.position, this.camera, this.width, this.height)) {
          projectile.beginExpire();
        }
      }

      for (const damageNumber of this.damageNumbers) {
        damageNumber.update(step);
      }

      for (const label of this.floatingLabels) {
        label.update(step);
      }

      this.collisionSystem.prepareFrame(this.enemies);
      if(underground&&this.combat.craft.spell){
        const craft=this.combat.craft;
        if(wasDashing&&this.player.dashDuration<=0)craft.request("dash");
        if(skillReady&&this.weaponSystem.hero.remaining>0)craft.request("skill");
        craft.update(this,step,undergroundDash);
      }
      if(!this.player.downed)this.weaponSystem.update(step, this);
      this.collisionSystem.update(step, this);
      this.removeDeadEntities();
    } else {
      this.camera.follow(this.player.position, step);
    }

    const subWorld = this.subBiomeSystem.world ?? this.cachedRenderWorld;
    this.cachedRenderWorld = subWorld;
    this.biomeAmbience.update(step, this.camera, subWorld);
    this.ambientLife.update(step, this);

    this.bossActive = false;

    for (const enemy of this.enemies) {
      if (enemy.isBoss && !enemy.isDead) {
        this.bossActive = true;
        break;
      }
    }
  }

  update(deltaTime) {
    this.syncGodMode();

    if (this.debugEnabled && this.debugChat.update(this, this.input)) {
      return;
    }

    if (this.debugEnabled && this.state === "playing" && this.input.justPressedKeys.has("F9")) {
      this.advanceLateGameBiomeForDebug();
    }

    if (this.input.justPressedKeys.has("F3")) {
      this.ui.showPerfStats = !this.ui.showPerfStats;
    }

    if (this.debugEnabled && this.input.justPressedKeys.has("F4")) {
      this.ui.showBalanceDebug = !this.ui.showBalanceDebug;
    }

    if (this.tryOpenPauseFromInput()) {
      return;
    }

    if(this.combat?.roads?.open(this))return;
    if(!this.rematch&&this.vault.check(this,deltaTime))return;
    if(this.combat?.adventure.input(this))return;
    if(!this.rematch?.drill)this.awakening?.input(this);
    if (this.state === "playing") {
      this.ui.handleHudInput(this.input);
    }

    this.hitStopTime = Math.max(0, this.hitStopTime - deltaTime);
    const hitStopFactor = this.hitStopTime > 0 ? 0.08 : 1;
    const step = deltaTime * this.timeScale * hitStopFactor;

    this.survivalTime += step;
    this.updateScreenShake(step);
    this.feedback.update(step);

    updateShrineBlessingTimers(this, step);
    updateClanEncounterModifiers(this, step);

    // Player mechanics: mouse/touch aim, dash (Shift/Space), manual Ink Flick (click or tap).
    const aim = this.input.getWorldAimDirection(this.player.position, this.camera);
    this.player.aimDirection = aim.direction;

    if (this.input.wasDashJustPressed()) {
      if (this.player.tryDash(this.input)) {
        this.expedition?.rally(this);
        this.combat?.dash(this);
        this.questSystem?.onDash();
      }
    }

    this.awakening?.update(this,step);
    const dashFrom=this.player.dashDuration>0 ? {...this.player.position} : null;
    const skillReady=this.weaponSystem.hero.remaining<=0;
    if(!this.player.downed)this.footing.update(this,step);
    if (this.state==="gameOver") return;
    if(!this.player.downed)this.player.update(step, this.input, this);
    if(!this.player.downed)this.player.updateFeel(step, this.feedback);
    this.resolveCourtyardActors();

    if (this.input.justPressedKeys.has("KeyE") || (!this.ui.mobile && this.input.consumeUiClick(this.ui.skillButton))) {
      if(!this.player.downed)this.weaponSystem.hero.cast(this, true);
    }

    if (this.input.consumeManualShootClick()) {
      if(!this.player.downed)this.weaponSystem.fireManualInkFlick(this, this.player.aimDirection);
    }


    this.applyPlayerWorldWrap();
    this.camera.follow(this.player.position, step);
    this.campaign?.update(this, step);
    this.beacon?.update(this, step);
    if(!this.rematch){
      if (!this.campaign) this.wilds.patrol(this,step);
      this.spawner.update(step, this);
      if (!this.campaign) {
        this.poiSystem.update(step, this);
        if(this.subBiomeSystem.stash)return;
        this.worldBossSystem.update(step, this);
      }
      this.worldSimulation.update(step, this);
      this.front.update(this,step);
      this.runMilestones.update(step, this);
    }

    for (const enemy of this.enemies) {
      enemy.update(step, this.player, this,enemyFooting);
    }

    this.resolveCourtyardActors(step);
    this.expedition?.update(this,step);
    if(this.state==="gameOver")return;
    this.questSystem?.update(step);
    this.traitSystem.update(step, this);
    this.synergySystem.update(step);
    this.buildEvolutionSystem?.update(step, this);
    this.magnetSystem.update(step, this);
    this.hazardSystem.update(step, this);
    if (this.state === 'gameOver') return;

    for (const projectile of this.projectiles) {
      projectile.update(step);

      if (projectile.alive && isOffScreen(projectile.position, this.camera, this.width, this.height)) {
        projectile.beginExpire();
      }
    }

    const skillCast=skillReady&&this.weaponSystem.hero.remaining>0;
    if(!this.rematch)this.breakables.update(this,step,dashFrom,skillCast);
    for (const damageNumber of this.damageNumbers) {
      damageNumber.update(step);
    }

    for (const xpGem of this.xpGems) {
      xpGem.update(step, this.player, this);
    }

    if (this.survivalTime >= this.nextGemStackTime) {
      if (GameConfig.world.endless) this.trailLoot.update(this);
      if (this.xpGems.length > 80) XPGem.compact(this.xpGems);
      if (this.coinPickups.length > 60) CoinPickup.compact(this.coinPickups);
      this.nextGemStackTime = this.survivalTime + 1;
    }

    for (const coinPickup of this.coinPickups) {
      coinPickup.update(step, this.player, this);
    }

    for (const chest of this.chests) {
      chest.update(step, this.player, this);
    }

    for (const label of this.floatingLabels) {
      label.update(step);
    }

    this.collisionSystem.prepareFrame(this.enemies);
    this.combat?.update(this,step,dashFrom,skillCast);
    if(this.state==="gameOver")return;
    if(!this.player.downed&&!this.rematch?.drill)this.weaponSystem.update(step, this);
    this.collisionSystem.update(step, this);
    if (this.state === 'gameOver') return;
    if (this.applyPlayerWorldWrap()) {
      this.camera.follow(this.player.position, step);
    }
    if (this.campaign?.won) return this.endRun();
    this.removeDeadEntities();
    if(this.rematch){
      if(this.rematch.foe.isDead||this.rematch.drill&&this.combat.reversals>=3)this.rematch.finish(this,true);
      return;
    }
    this.processLevelUps();

    const currentWorld = this.spawner.getWaveDirector().getCurrentWorld(this.biomeTime);

    if (currentWorld.id !== this.cachedRenderWorldId) {
      this.applyWorldTheme(currentWorld);
    }

    visitSite(this,currentWorld.id);
    this.cachedRenderWorld = currentWorld;
    this.biomeAmbience.update(step, this.camera, currentWorld);
    this.ambientLife.update(step, this);

    if (this.biomeTransition.time > 0) {
      this.biomeTransition.time = Math.max(0, this.biomeTransition.time - step);
    }

    this.bossActive = false;

    for (const enemy of this.enemies) {
      if (enemy.isBoss && !enemy.isDead) {
        this.bossActive = true;
        break;
      }
    }
  }

  resolveCourtyardActors(dt=0) {
    resolveCourtyardActors(this,dt);
  }

  // Elapsed survival time keeps advancing during an extended boss fight.
  get biomeTime() {
    if(this.rematch)return 0;
    if (this.campaign) return this.campaign.time(this.survivalTime);
    return Math.min(this.combat?.roads?.limit??Infinity,Math.max(0,this.survivalTime-(this.spawner?.overtime??0)));
  }

  applyPlayerWorldWrap() {
    const wrapped = this.worldMap.wrapPosition(this.player.position);

    if (!wrapped) {
      return false;
    }

    this.feedback.onWorldWrap(this.player.position);
    this.startScreenShake(2.5, 0.12);
    return true;
  }

  applyWorldTheme(currentWorld) {
    const prevWorldId = this.worldMap.activeWorldId;

    if (typeof this.worldMap.applyWorld === "function") {
      this.worldMap.applyWorld(currentWorld);
    } else {
      const paletteId = currentWorld?.tilePalette ?? "castleCourtyard";
      this.worldMap.setTilePalette(paletteId);

      if (currentWorld?.id) {
        this.worldMap.activeWorldId = currentWorld.id;
      }

      if (currentWorld?.decorationTypes?.length > 0) {
        this.worldMap.activeDecorationTypes = currentWorld.decorationTypes;
      }
    }

    if (
      prevWorldId &&
      currentWorld?.id &&
      prevWorldId !== currentWorld.id &&
      this.survivalTime > 0.05
    ) {
      this.biomeTransition.time = this.biomeTransition.duration;
      this.biomeTransition.fill = currentWorld.transitionFill ?? "#141820";
      this.feedback.onBiomeTransition();
    }

    if (currentWorld?.id) {
      this.cachedRenderWorldId = currentWorld.id;
      this.cachedRenderWorld = currentWorld;
    }
  }

  drawBiomeTransitionTint(ctx) {
    if (this.biomeTransition.time <= 0) {
      return;
    }

    const progress = this.biomeTransition.time / this.biomeTransition.duration;
    ctx.save();
    ctx.fillStyle = this.biomeTransition.fill;
    ctx.globalAlpha = progress * 0.38;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  render() {
    if(this.state==="spellcraft"){
      this.surface.show(false);
      this.spellTable.draw(this);
      return;
    }
    if(this.state==="crossroads"){
      this.surface.show(false);
      this.combat.roads.draw(this);
      return;
    }
    if(this.state==="vault"){
      this.surface.show(false);
      this.vault.draw(this);
      return;
    }
    if (this.pendingPatrol) {
      this.surface.show(false);
      this.pendingPatrol.draw(this);
      return;
    }
    if (this.defense) {
      this.surface.show(true);
      this.renderer.clear();
      drawDefense(this);
      return;
    }
    if (this.state === "warriorsDen" && this.warriorsDen.workshop?.open) return;
    if (this.state === "gameOver" && this.campaign) {
      this.surface.show(false);
      storyReport(this);
      this.battleReport?.draw(this);
      return;
    }
    this.surface.show(!["menu","shop","warriorsDen"].includes(this.state));
    this.renderer.clear();

    if (this.state === "menu") {
      this.menu.draw(this.input, this);
      this.ui.drawAudioControls(this.feedback.isMuted(), this.feedback.getVolume());
      return;
    }

    if (this.state === "shop") {
      this.shop.draw(this.input, this.saveData, this.metaUpgradeSystem);
      this.ui.drawAudioControls(this.feedback.isMuted(), this.feedback.getVolume());
      return;
    }

    if (this.state === "warriorsDen") {
      this.warriorsDen.draw(this.input, this);
      this.ui.drawAudioControls(this.feedback.isMuted(), this.feedback.getVolume());
      return;
    }

    const isGameplayView =
      this.state === "playing" ||
      this.state === "subBiome" ||
      this.state === "paused" ||
      this.state === "levelUp" ||
      this.state === "chestReward" ||
      this.state === "merchantShop" ||
      this.state === "shrineChoice" ||
      this.state === "clanEncounter" ||
      this.state === "rescueChoice" ||
      this.state === "gameOver";

    if (!isGameplayView) {
      return;
    }
    const world = this.surface.context;
    this.renderer.context = world;
    this.renderer.setShake(this.screenShake);
    const underground=this.subBiomeSystem.underground;
    if(underground)drawCrypt(world,this.subBiomeSystem);
    else this.drawPatrolGround(world);
    this.weaponSystem.hero.draw(world, this.camera);
    this.drawPatrolActors(world,underground);
  }

  drawPatrolGround(world) {
    this.breakables.prepare(this);
    this.renderer.drawBackground(this.camera, this.worldMap, this.cachedRenderWorld, {
      focus: this.player?.position ?? null,
      bossActive: this.bossActive,
      runEventOverlays: this.state === "subBiome" ? [] : this.spawner.getRunDirector().getVisualOverlays(),
      subBiomeOverlay: this.subBiomeSystem.getWorldOverlay(),
      climate: this.worldSimulation,
    });
    this.drawBiomeTransitionTint(world);
    this.biomeAmbience.draw(world, this.camera);
    this.ambientLife.draw(world, this.camera, this.width, this.height);
    this.breakables.draw(world,this);
    if(this.combat&&!this.subBiomeSystem.stash){
      this.combat.ground.draw(world,this);
      drawAdventure(world,this,this.combat.adventure);
    }
    if (this.campaign) drawJourney(world, this);
    if (this.beacon && !this.subBiomeSystem.stash) drawBeacons(world, this);
    this.vault.drawDoor(world,this);
    if(this.front.active&&!this.subBiomeSystem.stash)this.front.draw(world,this);
    else this.worldSimulation.drawWeatherParticles(world, this.camera);
    if(!this.subBiomeSystem.stash)this.combat?.draw(world,this);
  }

  drawPatrolActors(world,underground) {
    if(!this.subBiomeSystem.stash)this.awakening?.draw(world,this);
    this.renderer.drawWeaponEffects(this.weaponSystem, this.player, this.camera);
    this.renderer.drawProjectiles(this.projectiles, this.camera);
    this.renderer.drawXPGems(this.xpGems, this.camera);
    this.renderer.drawCoinPickups(this.coinPickups, this.camera);
    this.renderer.drawMagnetPickups(this.magnetSystem.pickups, this.camera);
    this.renderer.drawChests(this.chests, this.camera);
    if (this.state !== "subBiome") {
      this.renderer.drawRunEventMarkers([
        ...this.spawner.getRunDirector().getEventMarkers(),
        ...this.poiSystem.getMarkers(),
      ], this.camera);
      this.renderer.drawWorldBossSigns(this.worldBossSystem.getMarkers(), this.camera);
    } else {
      this.renderer.drawSubBiomeHerbs(this.subBiomeSystem.getHerbPickups(), this.camera);
      this.renderer.drawSubBiomePortal(this.subBiomeSystem.getPortalMarker(), this.camera);
    }
    if(!this.subBiomeSystem.stash) this.renderer.drawBreaches(this.spawner.breaches,this.survivalTime,this.camera);
    if(!underground)this.wilds.drawBells(world,this);
    drawGate(world,this,this.expedition?.gate);
    this.renderer.drawHazards(this.hazardSystem.hazards, this.camera);
    if(!this.subBiomeSystem.stash)this.combat?.roads?.curse?.draw(world,this);
    this.renderer.drawEnemies(this.enemies, this.camera);
    if(this.combat&&!this.subBiomeSystem.stash)drawRanks(world,this,this.combat.adventure.band);
    this.expedition?.draw(world,this);
    this.wilds.drawThreats(world,this);
    this.renderer.drawTrailWarnings(this.hazardSystem.hazards,this.camera);
    this.renderer.drawEnemyProjectiles(this.hazardSystem.projectiles, this.camera);
    drawFireflies(world, this);
    this.footing.draw(world,this);
    this.renderer.drawPlayer(this.player, this.camera, {
      attack:this.subBiomeSystem.stash?null:this.combat?.pose,
      magnetBurstActive: this.magnetSystem.isBurstActive(),
      magnetBurstPulse: this.magnetSystem.isBurstActive()
        ? this.magnetSystem.getBurstTimeRemaining() / Math.max(0.001, this.magnetSystem.getBurstDuration())
        : 0,
    });
    if (this.state === "playing" || this.state === "subBiome") {
      this.renderer.drawAimIndicator(
        this.player,
        this.camera,
        this.player.aimDirection,
        this.input.isMouseInCanvas(),
      );
    }
    if(!underground)this.worldMap.drawForeground(world, this.camera, this.player.position);
    else drawSpell(world,this.combat.craft,this.camera,this.player.position);
    this.renderer.drawParticles(this.feedback.particles, this.camera);
    this.feedback.finishes.draw(world,this.camera);
    if(!this.subBiomeSystem.stash&&this.combat){
      this.combat.legend.foreground(world,this);
      drawSpell(world,this.combat.craft,this.camera,this.player.position);
    }
    if(this.combat&&(underground||!this.subBiomeSystem.stash)){
      drawRune(world,this,this.combat.craft);
      const trial=this.combat.hunt.trial;
      if(!underground&&trial?.wave.current&&!trial.boss.isDead){
        world.save();world.scale(this.camera.zoom,this.camera.zoom);
        world.translate(-this.camera.position.x,-this.camera.position.y);
        drawWave(world,trial.wave.current,true);world.restore();
      }
    }
    this.renderer.drawFloatingLabels(this.floatingLabels, this.camera);
    this.renderer.drawDamageNumbers(this.damageNumbers, this.camera);

    this.worldBossSystem.drawScreenTint(world, this.width, this.height);
    this.expedition?.drawCalls(world,this);
    this.renderer.resetTransform();
    this.renderer.context = this.context;
    const boss = this.enemies.find(enemy => enemy.isBoss && !enemy.isDead);
    this.ui.draw({
      nightmare: this.nightmare,
      challengeTarget: this.expedition?null:this.challengeTarget,
      boss,
      hero: this.weaponSystem.hero,
      heroId: this.player.characterId,
      title: GameIdentity.title,
      fps: this.fps,
      worldWidth: this.surface.canvas.width,
      playerPosition: this.player.position,
      playerHealth: this.player.health,
      playerMaxHealth: this.player.maxHealth,
      killCount: this.killCount,
      survivalTime: this.survivalTime,
      enemyCount: this.enemies.length,
      finalLevel: this.finalLevel,
      playerLevel: this.player.level,
      xpFlash:this.feedback.xpFlash, xpTint:this.feedback.xpTint,
      playerXP: this.player.xp,
      playerXPToNextLevel: this.player.xpToNextLevel,
      weapons: this.weaponSystem.getOwnedWeaponSummary(),
      passives: [
        ...this.passiveSystem.getOwnedPassiveSummary(),
        ...this.buildEvolutionSystem.getEvolvedSummary(),
      ],
      coins: this.coins,
      wave: this.spawner.getWaveDirector().getDisplayInfo(this.biomeTime),
      waveAnnouncement: boss?.trial ? null :
        this.combat?.roads?.curse?.arrival(this) ??
        this.spawner.getBossDirector().getAnnouncement() ??
        (this.survivalTime<4?null:this.spawner.getWaveDirector().getAnnouncement()),
      runEventNotification: boss?.trial ? null :
        this.runMilestones.getNotification() ??
        this.spawner.getRunDirector().getNotification(),
      balanceDebug: this.debugEnabled && this.ui.showBalanceDebug
        ? this.getBalanceDebugSnapshot()
        : null,
      discoveryNotification: this.poiSystem.getDiscoveryNotification(),
      worldBossNotification: this.worldBossSystem.getHudNotification(),
      worldSimulationHud: this.front.active&&!this.subBiomeSystem.stash ?
        {...this.worldSimulation.getHudPayload(),weatherLabel:this.front.name} : this.worldSimulation.getHudPayload(),
      subBiomeHud: underground?{underground:true}:this.subBiomeSystem.getHudPayload(),
      muted: this.feedback.isMuted(),
      volume: this.feedback.getVolume(),
      lowHealthPulse: this.feedback.getLowHealthPulse(),
      dashCooldownProgress: this.player.getDashCooldownProgress(),
      manualShotCooldownProgress: this.weaponSystem.getManualShotCooldownProgress(),
      projectileCount: this.projectiles.length,
      particleCount: this.feedback.particles.particles.length,
      pickupCount: this.xpGems.length + this.coinPickups.length + this.magnetSystem.pickups.length,
      showPauseButton: this.state === "playing" || this.state === "subBiome",
      showPerfStats: this.ui.showPerfStats,
      questTracker: this.campaign||this.rematch ? null : this.questSystem?.getTrackerData(),
    });
    if(underground){
      cryptHud(this.context,this.subBiomeSystem);
      spellMeter(this.context,this,this.combat.craft);
    }
    if (this.beacon) drawBeaconHud(this.context, this);
    if (this.state === 'playing' && !this.ui.questExpanded && !this.ui.showPerfStats) {
      this.feedback.finishes.drawChain(this.context);
    }

    if (this.state === "levelUp") {
      if(!this.expedition?.draft?.hostReady)this.ui.drawLevelUp(this.levelUpChoices, this.input, this.upgradeSystem.canRedraw());
      drawOffer(this.context,this);
      hostDraftStatus(this.context,this.expedition?.draft);
    }

    if (this.state === "chestReward") {
      this.ui.drawChestReward(this.chestReward, this.chestAnimation, this.input);
    }

    if (this.state === "merchantShop") {
      this.ui.drawMerchantShop(this.merchantOffers, this, this.input);
    }

    if (this.state === "shrineChoice") {
      this.ui.drawShrineChoice(this.shrineBlessings, this.input);
    }

    if (this.state === "clanEncounter") {
      this.ui.drawClanEncounter(
        this.clanEncounter?.encounter,
        this.clanEncounter?.dialogueTime ?? 0,
        this.input,
      );
    }

    if (this.state === "rescueChoice") {
      this.ui.drawRescueChoice(this.rescueEvent?.event, this.rescueEvent?.dialogueTime ?? 0, this.input);
    }

    if(this.rematch&&this.state!=="playing")return this.rematch.overlay(this);
    if (this.state === "gameOver") {
      this.ui.drawGameOver(this.runSummary, this.leaderboardView, this.input);
      this.battleReport?.draw(this);
    }

    if (this.state === "paused") {
      this.pauseMenu.draw(this.input, this, this.shop);
      if (this.ui.mobile) this.ui.drawAudioControls(this.feedback.isMuted(), this.feedback.getVolume());
    }

    this.renderer.drawLowHealthOverlay(
      this.player.health,
      this.player.maxHealth,
      this.feedback.getLowHealthPulse(),
    );
    if (this.debugEnabled) {
      this.debugChat.draw(this);
    }
    this.drawSubBiomeScreenFade();
    if (this.campaign && this.state === "playing") drawObjective(this.context, this);
    if(this.state==="playing"&&!this.rematch?.drill)this.awakening?.hud(this.context,this);
    this.front.hud(this.context,this);
    this.vault.hud(this.context,this);
    this.input.touch.fieldButton=null;
    if(this.state==="playing"&&!this.subBiomeSystem.stash&&this.combat){
      this.combat.hunt.hud(this.context,this);
      this.combat.legend.hud(this.context,this);
      spellMeter(this.context,this,this.combat.craft);
      adventureHud(this.context,this,this.combat.adventure);
      if(!this.ui.questExpanded)this.combat.roads?.curse?.hud(this.context,this);
    }
    if(this.rematch)this.rematch.overlay(this);
    this.input.touch.draw(this.context, this.ui);
  }

  drawSubBiomeScreenFade() {
    const alpha = this.subBiomeSystem.getScreenFadeAlpha();

    if (alpha <= 0.01) {
      return;
    }

    const fill = this.subBiomeSystem.screenTransition?.fill ?? "#0a0a12";
    this.context.save();
    this.context.fillStyle = fill;
    this.context.globalAlpha = alpha;
    this.context.fillRect(0, 0, this.width, this.height);
    this.context.restore();
  }

  removeDeadEnemies() {
    let writeIndex = 0;

    for (const enemy of this.enemies) {
      if (enemy.isDead && enemy.deathLinger <= 0) {
        continue;
      }

      this.enemies[writeIndex] = enemy;
      writeIndex += 1;
    }

    this.enemies.length = writeIndex;
  }

  removeDeadEntities() {
    this.removeDeadEnemies();
    removeDeadInPlace(this.projectiles, (projectile) => this.projectilePool.release(projectile));
    removeDeadInPlace(this.damageNumbers);
    removeDeadInPlace(this.xpGems);
    removeDeadInPlace(this.coinPickups);
    removeDeadInPlace(this.chests);
    removeDeadInPlace(this.floatingLabels);
    this.magnetSystem.removeDeadPickups();
  }

  resetRun() {
    if (this.defense) {
      this.camera.zoom = this.defense.previousZoom;
      this.input.touch.setDefense(false);
    }
    this.defense = null;
    this.footing = new Footing();
    this.wilds = new WildHunt();
    this.campaign = null;
    this.awakening=null;
    this.combat=null;
    this.spellTable=null;
    this.ui.dashStyle=null;
    this.vault=new SecretVault();
    this.front=new BiomeFront();
    this.breakables=this.worldMap.breakables=new Breakables();
    this.seenIntros=new Set();
    this.entrance=null;
    this.beacon = null;
    this.expedition = null;
    const keepGodMode = this.debugEnabled && this.godMode;
    const keepTimeScale = keepGodMode ? this.timeScale : 1;
    this.survivalTime = 0;
    this.debugStartSurvivalTime = readDebugStartSurvivalTime();
    this.killCount = 0;
    this.bossDefeatedCount = 0;
    this.runEvolutions = [];
    this.startingCoinBonus = 0;
    this.finalLevel = 1;
    this.runModifiers = createDefaultRunModifiers();
    this.runEventXpMultiplier = 1;
    this.runEventResourceMultiplier = 1;
    this.runEventSpawnIntervalMultiplier = 1;
    this.runEventEnemyDamageMultiplier = 1;
    this.runBlessingModifiers = {
      enemySpeedMultiplier: 1,
      damageTakenMultiplier: 1,
      critThresholdBonus: 0,
      enemyDamageMultiplier: 1,
    };
    this.shrineBlessingTimers = [];
    this.merchantOffers = null;
    this.merchantEventInstanceId = null;
    this.shrineBlessings = null;
    this.shrineEventInstanceId = null;
    this.clanEncounter = null;
    this.clanEncounterEventInstanceId = null;
    this.clanEncounterModifiers = [];
    this.rescueEvent = null;
    this.rescueEventInstanceId = null;
    this.poiShrineInstanceId = null;
    this.poiSystem.reset();
    this.worldBossSystem.reset();
    this.subBiomeSystem.reset();
    this.ambientLife.reset();
    this.worldSimulation.resetRun();
    this.runMilestones.reset();
    this.hitStopTime = 0;
    this.battleReport=new BattleReport();
    this.runTracker = createDefaultRunTracker();
    this.runTracker.repBaseline = { ...(this.saveData?.clanReputation ?? {}) };
    this.runTracker.bonesBaseline = this.saveData?.metaCurrencies?.ancientBones ?? 0;
    this.runTracker.shardsBaseline = this.saveData?.metaCurrencies?.spiritShards ?? 0;
    this.clanReviveUsed = false;
    this.screenShake = { amount: 0, time: 0, duration: 0 };
    this.feedback.clearRunEffects();
    this.player = new Player(0, 0, this.saveData.selectedCharacter ?? DEFAULT_CHARACTER_ID);
    this.enemies = [];
    this.projectiles = [];
    this.damageNumbers = [];
    this.xpGems = [];
    this.worldMap.landscape.visitId = null;
    this.nextGemStackTime = 0;
    this.trailLoot = new TrailLoot();
    this.coinPickups = [];
    this.chests = [];
    this.floatingLabels = [];
    this.magnetSystemExtraCollectibles = [];
    this.coins = 0;
    this.levelUpChoices = [];
    this.chestReward = null;
    this.chestAnimation = null;
    this.runSummary = null;
    this.godMode = keepGodMode;
    this.debugRun = keepGodMode || this.debugStartSurvivalTime > 0;
    this.timeScale = keepGodMode ? keepTimeScale : 1;
    this.spawner = new Spawner(this.camera);
    if (this.nightmare) {
      this.spawner.nextBreach = 4;
      this.spawner.nextMark = 24;
      this.spawner.nextPack = 2;
    }
    this.weaponSystem = new WeaponSystem(this.saveData.startingWeapon);
    this.passiveSystem = new PassiveSystem();
    this.collisionSystem = new CollisionSystem();
    this.upgradeSystem = new UpgradeSystem();
    this.chestRewardSystem = new ChestRewardSystem();
    this.chestDropSystem = new ChestDropSystem();
    this.traitSystem = new TraitSystem();
    this.synergySystem = new SynergySystem();
    this.buildFamilySystem = new BuildFamilySystem();
    this.buildFamilySystem.bindEffectsState(createBuildFamilyEffectState());
    this.buildEvolutionSystem = new BuildEvolutionSystem();
    this.legendaryRelicSystem = new LegendaryRelicSystem();
    this.bossRewardSystem = new BossRewardSystem();
    this.questSystem.resetForRun();
    this.magnetSystem = new MagnetSystem();
    this.hazardSystem = new HazardSystem();
    this.hazardSystem.reset();
    this.metaUpgradeSystem.applyToRun(this);
    this.permanentUpgradeSystem.applyToRun(this);
    this.clanRewardSystem.applyToRun(this);
    this.rescuedCatSystem.applyToRun(this);
    applyCharacterToRun(this);
    applyKingdom(this);
    syncPlayerStatsFromRunModifiers(this);
    this.logRunStartBonusesIfDebug();
    this.worldMap.applyWorld(getWorldForWave(getWaveForTime(0)));
    this.cachedRenderWorld = getWorldForWave(getWaveForTime(0));
    this.cachedRenderWorldId = this.cachedRenderWorld.id;
    this.bossActive = false;
    this.biomeTransition.time = 0;
    this.camera.snapTo(this.player.position);
    this.syncGodMode();
  }

  killPlayerByDebug() {
    if (!this.debugEnabled || this.state !== "playing") {
      return;
    }

    this.godMode = false;
    this.timeScale = 1;
    this.debugRun = true;
    this.syncGodMode();
    this.player.godMode = false;
    this.player.invincibilityTime = 0;
    this.player.health = 0;
    this.player.isDead = true;
    this.endRun();
  }

  setGodMode(enabled, timeScale = 1) {
    if (!this.debugEnabled) {
      return;
    }

    this.godMode = Boolean(enabled);
    if (this.godMode || timeScale !== 1) this.debugRun = true;
    this.timeScale = enabled ? timeScale : 1;
    this.syncGodMode();
  }

  syncGodMode() {
    applyGodModeToPlayer(this);
  }

  getBalanceDebugSnapshot() {
    return getBalanceDebugSnapshot(this);
  }

  logRunStartBonusesIfDebug() {
    if (!this.debugEnabled) {
      return;
    }

    const playable = getPlayableCatDefinition(this.saveData?.selectedCharacter);
    const helpers = this.rescuedCatSystem.getActiveHelperBonusSummary(this.saveData);

    console.group("[Run Start] Camp bonuses");
    console.log("Playable cat:", playable.id, playable.name, playable.passiveLabel);
    console.log("Assigned helpers:", helpers.assignedIds);
    console.log("Helper bonuses:", helpers.perCat.map((entry) => `${entry.name}: ${entry.label}`));
    console.log("Helper totals:", helpers.totalLabels);
    console.log("Final runModifiers:", { ...this.runModifiers });
    console.log("Player stats:", {
      speed: this.player.speed,
      pickupRadius: this.player.pickupRadius,
      magnetRadius: this.player.magnetRadius,
      maxHealth: this.player.maxHealth,
    });
    console.groupEnd();
  }

  requestChapter(index) {
    if (!chapters[index] || !Number.isInteger(index) || index > this.saveData.journey.cleared) return;
    this.pendingPatrol = new PatrolLoading(this, false, null, null, false, index);
  }

  requestPatrol(nightmare = this.nightmare, race = null, expedition = false) {
    if(expedition && !squadRoster(this.saveData).some(p=>p.leader)){
      this.enterDen();
      this.warriorsDen.openPanel("expedition");
      return;
    }
    this.pendingPatrol = new PatrolLoading(this, nightmare, race, null, expedition);
  }

  startDefense(nightmare,endless = false) {
    this.nightmare = nightmare;
    this.feedback.ensureAudio();
    this.pauseMenu.reset();
    this.resetRun();
    this.defense = new KingdomDefense(this,endless);
  }

  startRun(nightmare = this.nightmare, race = null, expedition = false, chapter = null) {
    warmPatrolImages();
    huntArt();
    this.nightmare = nightmare;
    this.feedback.ensureAudio();
    this.pauseMenu.reset();
    this.resetRun();
    if (chapter !== null) {
      this.campaign = new KingdomJourney(this, chapter);
      this.applyWorldTheme(this.spawner.getWaveDirector().getCurrentWorld(this.biomeTime));
    } else if (race) this.beacon = new BeaconRun(race.target);
    else if(expedition)this.expedition=new SquadExpedition(this);
    beginAwakening(this);
    if(!this.coop&&!this.beacon){
      this.combat=new Combat(this);
      this.ui.dashStyle=this.combat.style;
    }

    if (this.debugStartSurvivalTime > 0) {
      this.survivalTime = this.debugStartSurvivalTime;
      this.applyWorldTheme(this.spawner.getWaveDirector().getCurrentWorld(this.biomeTime));
    }

    this.state = "playing";
    this.worldSimulation.beginRun(this);
    this.spawner.getWaveDirector().announceEntry(
      this.spawner.getWaveDirector().getCurrentWorld(this.biomeTime),
    );
  }

  setSurvivalTimeForDebug(seconds) {
    if (!this.debugEnabled) {
      return false;
    }

    this.debugRun = true;
    this.spawner.overtime=0;
    this.combat?.roads?.reset(this);
    this.spawner.getBossDirector().reset();
    this.enemies=this.enemies.filter(e=>!e.guardian);
    this.hazardSystem.reset();
    this.survivalTime = Math.max(0, seconds);
    this.applyWorldTheme(this.spawner.getWaveDirector().getCurrentWorld(this.biomeTime));
    this.worldMap.decorationCache?.clear?.();
    return true;
  }

  advanceLateGameBiomeForDebug() {
    if (!this.debugEnabled) {
      return false;
    }

    const nextTime = getTimeForNextLateGameBiome(this.survivalTime);
    return this.setSurvivalTimeForDebug(nextTime);
  }

  jumpToLateGameBiomeForDebug(biomeIndex) {
    if (!this.debugEnabled) {
      return false;
    }

    return this.setSurvivalTimeForDebug(getTimeForLateGameBiomeIndex(Number(biomeIndex)));
  }

  openChest(chest) {
    if (this.state !== "playing" || this.player.isDead) {
      return;
    }

    this.magnetSystem.trySpawnFromChest(this, chest.position.x, chest.position.y);

    // Blood Price trait: stronger rewards, but opening costs HP unless already low.
    const bloodPrice = this.traitSystem?.hasBloodPrice() ?? false;

    if (bloodPrice && this.player.health > this.player.maxHealth * 0.35) {
      const cost = Math.round(this.player.maxHealth * 0.12);
      this.player.health = Math.max(1, this.player.health - cost);
    }

    this.chestReward = this.chestRewardSystem.rollRewards(this, {
      tier: chest.tier ?? "common",
      bloodPrice,
    });

    if (chest.bonusRewards?.length) {
      for (const bonus of chest.bonusRewards) {
        if (!this.chestReward.rewards.some((reward) => reward.type === bonus.type && reward.name === bonus.name)) {
          this.chestReward.rewards.unshift(bonus);
        }
      }
    }

    this.chestAnimation = { time: 0 };
    this.questSystem?.onChestOpened();
    this.runTracker.chestsOpened = (this.runTracker.chestsOpened ?? 0) + 1;
    this.feedback.onChestOpen();
    this.state = "chestReward";
  }

  endRun() {
    if(this.rematch)return this.rematch.finish(this,false);
    if (this.defense) {
      this.defense.finish(this, "fallen");
      return;
    }
    if (this.state === "gameOver" || (this.godMode && !this.campaign?.won)) {
      return;
    }

    if(this.player.isDead&&this.combat?.legend.revive(this))return;
    if (this.player.isDead && this.legendaryRelicSystem?.tryRevive(this)) {
      return;
    }

    if (this.subBiomeSystem?.stash) {
      this.subBiomeSystem.restoreOverworld(this);
      this.subBiomeSystem.reset();
    } else if (this.state === "subBiome") {
      this.subBiomeSystem.reset();
    }

    this.finalLevel = this.player.level;
    this.worldSimulation.onRunEnd(this);
    this.questSystem?.onRunEnd();
    this.campaign?.reward(this);
    this.saveData.totalCoins += this.coins;

    const { summary, rewards } = this.runResultsSystem.finalize(this);
    if(this.expedition){
      summary.expedition=this.expedition.report();
      summary.duoLoss=this.expedition.loss;
      summary.revives=this.expedition.revives||0;
      summary.missedGate=!!this.expedition.failed;
      summary.extractions=this.expedition.extractions??0;
      summary.nightmare=this.nightmare;
    } else if (this.nightmare) {
      const best = this.saveData.nightmareBest;
      const seconds = Math.floor(this.survivalTime);
      summary.nightmare = true;
      summary.target = this.challengeTarget;
      summary.worldId = this.spawner.getWaveDirector().getCurrentWorld(this.biomeTime)?.id;
      summary.newBest = !this.debugRun && (!best || seconds > best.seconds ||
        (seconds === best.seconds && this.killCount > best.kills));
      if (summary.newBest) {
        this.saveData.nightmareBest = { seconds, kills:this.killCount, guardians:this.bossDefeatedCount };
      }
      summary.nightmareBest = this.saveData.nightmareBest;
    }
    finishVisit(this);
    this.runResultsSystem.applyRewards(this, rewards);
    this.relicCollectionSystem.recordRun(this, summary);
    this.trophyHallSystem.recordRun(this.saveData, summary);
    this.metaQuestBoard.getBoardData(this.saveData);
    this.saveSystem.save(this.saveData);

    this.runSummary = {
      ...summary,
      combat:this.combat?{
        perfects:this.combat.perfects,combos:this.combat.combos,
        reversals:this.combat.reversals,crossings:this.combat.craft.crossings,
        relics:[...this.combat.relics.values(),this.combat.legend.form,this.combat.craft.spell].filter(Boolean).map(r=>r.name)
      }:null,
      race: this.beacon ? {finish:this.beacon.result?.finish, count:this.beacon.index} : null,
      debugRun: this.debugRun,
      totalCoins: this.saveData.totalCoins,
      metaRewards: rewards,
    };

    this.battleReport.finish(this);
    if (!this.debugRun && !this.expedition && !this.campaign) {
      const hero = getPlayableCatDefinition(this.saveData.selectedCharacter);
      this.leaderboard.recordLocal(this.runSummary, hero.name);
    }
    if (this.campaign?.won) this.feedback.audio.play("sanctuaryBell");
    else this.feedback.onGameOver();
    this.state = "gameOver";
    if (!this.nightmare && !this.debugRun && !this.expedition && !this.campaign) this.beginLeaderboardFlow();
    else this.leaderboardView = this.createLeaderboardView();
  }

  createLeaderboardView() {
    const savedName = this.saveData?.settings?.playerName ?? "";

    return {
      configured: false,
      online: false,
      personal: [],
      name: typeof savedName === "string" ? savedName : "",
      status: "",
      statusError: false,
      submitted: false,
      submitting: false,
      loading: false,
      loadError: false,
      entries: [],
    };
  }

  beginLeaderboardFlow() {
    this.leaderboardView = this.createLeaderboardView();
    this.leaderboardView.configured = this.leaderboard.isConfigured();
    this.leaderboardView.personal = this.leaderboard.localScores(false);
  }

  startNameCapture() {
    if (this.nameCaptureHandler) {
      return;
    }

    this.nameCaptureHandler = (event) => this.handleNameKey(event);
    window.addEventListener("keydown", this.nameCaptureHandler, true);
  }

  stopNameCapture() {
    if (!this.nameCaptureHandler) {
      return;
    }

    window.removeEventListener("keydown", this.nameCaptureHandler, true);
    this.nameCaptureHandler = null;
  }

  handleNameKey(event) {
    if (this.state !== "gameOver" || this.battleReport?.open || this.leaderboardView.submitted) {
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      this.submitLeaderboardScore();
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();
      event.stopPropagation();
      this.leaderboardView.name = this.leaderboardView.name.slice(0, -1);
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      event.stopPropagation();

      if (this.leaderboardView.name.length < 12) {
        this.leaderboardView.name += event.key;
      }
    }
  }

  async refreshLeaderboard() {
    const view = this.leaderboardView;
    if (!view.configured || view.loading || this.nightmare) return;
    view.online = true;
    view.loading = true;
    view.loadError = false;

    const result = await this.leaderboard.getTopScores(10);

    if (this.leaderboardView !== view) {
      return;
    }

    view.loading = false;

    if (result.ok) {
      view.entries = result.scores;
      if (this.state === "gameOver" && !view.submitted) this.startNameCapture();
    } else {
      view.loadError = true;
      this.stopNameCapture();
    }
  }

  async submitLeaderboardScore() {
    const view = this.leaderboardView;

    if (this.expedition || this.nightmare || this.debugRun || !view.online || view.loadError || view.loading || !view.configured || view.submitting || view.submitted || !this.runSummary) {
      return;
    }

    const score = this.leaderboard.buildScoreRow(this.runSummary, view.name);

    if (!this.leaderboard.validateScore(score)) {
      view.status = "Survive at least " + MIN_SURVIVAL_TIME + "s to submit";
      view.statusError = true;
      return;
    }

    view.submitting = true;
    view.status = "Submitting...";
    view.statusError = false;

    // Persist the cleaned name so it is remembered next time.
    this.saveData.settings = { ...this.saveData.settings, playerName: score.player_name };
    this.saveSystem.save(this.saveData);

    const result = await this.leaderboard.submitScore(score);

    if (this.leaderboardView !== view) {
      return;
    }

    view.submitting = false;

    if (result.ok) {
      view.submitted = true;
      view.name = score.player_name;
      view.status = "Score submitted!";
      view.statusError = false;
      this.stopNameCapture();
      this.refreshLeaderboard();
    } else {
      view.status = "Score not posted. Try again later.";
      view.statusError = true;
    }
  }

  processLevelUps() {
    if (this.player.isDead) {
      return;
    }

    if (this.state !== "playing" && this.state !== "levelUp") {
      return;
    }

    while (this.player.canLevelUp()) {
      this.player.levelUpOnce();
      this.finalLevel = this.player.level;
      this.levelUpChoices = this.upgradeSystem.getChoices(3, this);
      this.ui.layoutUpgradeChoiceCards(this.levelUpChoices);
      beginDraft(this);
      this.ui.beginLevelUpPresentation();
      this.feedback.onLevelUp();
      this.state = "levelUp";
      return;
    }

    this.state = "playing";
  }

  chooseUpgrade(choiceIndex) {
    const choice = this.levelUpChoices[choiceIndex];

    if (!choice || this.state !== "levelUp" || this.player.isDead) {
      return;
    }

    this.upgradeSystem.applyUpgrade(this, choice);
    this.finishUpgrade();
  }

  finishUpgrade() {
    if(hostReady(this)){this.levelUpChoices=[];return;}
    this.levelUpChoices = [];

    if (this.player.canLevelUp()) {
      this.state = "playing";
      this.processLevelUps();
      return;
    }

    this.state = "playing";
  }

  addHitStop(duration) {
    this.hitStopTime = Math.max(this.hitStopTime, duration);
  }

  startScreenShake(amount, duration) {
    // Camera shake disabled.
  }

  updateScreenShake(deltaTime) {
    this.screenShake.time = Math.max(0, this.screenShake.time - deltaTime);
  }

  updateFPS(deltaTime) {
    if (deltaTime <= 0) {
      return;
    }

    // Average the actual callback intervals before converting to FPS.
    if (deltaTime > 1) { this.frameCount = this.frameSeconds = 0; return; }
    this.frameCount++;
    this.frameSeconds += deltaTime;
    if (this.frameSeconds >= .75) {
      this.fps = this.frameCount / this.frameSeconds;
      this.frameCount = this.frameSeconds = 0;
    }
  }
}

function readDebugStartSurvivalTime() {
  if (typeof window === "undefined" || !isDebugEnabled()) {
    return 0;
  }

  const params = new URLSearchParams(window.location.search);
  const startTime = Number(params.get("startTime"));
  const startMin = Number(params.get("startMin"));

  if (Number.isFinite(startTime) && startTime > 0) {
    return startTime;
  }

  if (Number.isFinite(startMin) && startMin > 0) {
    return startMin * 60;
  }

  return 0;
}

function showRuntimeError(error) {
  const shell = document.querySelector("#game-shell");

  if (!shell) {
    return;
  }

  shell.innerHTML = `
    <div style="max-width:720px;padding:32px;text-align:center;font-family:monospace;">
      <h1 style="color:#ffe09a;margin:0 0 16px;">${GameIdentity.title} crashed</h1>
      <p style="color:#d9e8e2;line-height:1.6;">Reload the page to try again.</p>
      <pre style="margin-top:20px;padding:16px;background:rgba(0,0,0,0.35);color:#ff9a9a;text-align:left;overflow:auto;">${error?.stack ?? error?.message ?? error}</pre>
    </div>
  `;
}
