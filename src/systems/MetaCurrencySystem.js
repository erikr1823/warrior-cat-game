export class MetaCurrencySystem {
  bindSaveData(saveData) {
    this.saveData = saveData;
  }

  get(currency) {
    return this.saveData?.metaCurrencies?.[currency] ?? 0;
  }

  getAll() {
    return {
      coins: this.saveData?.totalCoins ?? 0,
      spiritShards: this.get("spiritShards"),
      ancientBones: this.get("ancientBones"),
    };
  }

  canAfford(currency, amount) {
    if (amount <= 0) {
      return true;
    }

    if (currency === "coins") {
      return (this.saveData?.totalCoins ?? 0) >= amount;
    }

    return this.get(currency) >= amount;
  }

  add(currency, amount, saveSystem = null) {
    if (amount <= 0) {
      return 0;
    }

    if (currency === "coins") {
      this.saveData.totalCoins = (this.saveData.totalCoins ?? 0) + amount;
    } else {
      if (!this.saveData.metaCurrencies) {
        this.saveData.metaCurrencies = { spiritShards: 0, ancientBones: 0 };
      }

      this.saveData.metaCurrencies[currency] = this.get(currency) + amount;

      if (currency === "ancientBones") {
        this.saveData.questMeta = {
          ...(this.saveData.questMeta ?? {}),
          ancientBones: this.saveData.metaCurrencies.ancientBones,
        };
      }
    }

    saveSystem?.save(this.saveData);
    return amount;
  }

  spend(currency, amount, saveSystem = null) {
    if (!this.canAfford(currency, amount)) {
      return false;
    }

    if (currency === "coins") {
      this.saveData.totalCoins -= amount;
    } else {
      this.saveData.metaCurrencies[currency] = this.get(currency) - amount;

      if (currency === "ancientBones") {
        this.saveData.questMeta = {
          ...(this.saveData.questMeta ?? {}),
          ancientBones: this.saveData.metaCurrencies.ancientBones,
        };
      }
    }

    saveSystem?.save(this.saveData);
    return true;
  }

  grantReward(reward, saveSystem = null) {
    if (!reward?.type || !reward.amount) {
      return;
    }

    if (reward.type === "spiritShards" || reward.type === "ancientBones" || reward.type === "coins") {
      this.add(reward.type === "coins" ? "coins" : reward.type, reward.amount, saveSystem);
    }
  }
}
