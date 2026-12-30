"use strict";

const { IOSConfig, withEntitlementsPlist, withXcodeProject } = require("expo/config-plugins");

// Register first: mods run in reverse order, so these see what every other plugin added.
module.exports = function withIosTeamOverride(config, teamId) {
  const withoutPush = withEntitlementsPlist(config, (modConfig) => {
    delete modConfig.modResults["aps-environment"];
    return modConfig;
  });
  // Expo names the team only on targets that exist before expo-sharing adds its extension, and
  // Xcode assigns an App Group only to targets that name one.
  return withXcodeProject(withoutPush, (modConfig) => {
    IOSConfig.DevelopmentTeam.updateDevelopmentTeamForPbxproj(modConfig.modResults, teamId);
    return modConfig;
  });
};
