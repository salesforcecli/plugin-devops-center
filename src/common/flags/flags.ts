/*
 * Copyright 2026, Salesforce, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { ConfigAggregator, Messages, Org, OrgConfigProperties } from '@salesforce/core';
import { Duration } from '@salesforce/kit';
import { Flags } from '@salesforce/sf-plugins-core';
import { Flags as OclifFlags } from '@oclif/core';
import { BooleanFlag, OptionFlag } from '@oclif/core/interfaces';
import ConfigMeta, { ConfigVars } from '../../configMeta.js';

Messages.importMessagesDirectoryFromMetaUrl(import.meta.url);
const messages = Messages.loadMessages('@salesforce/plugin-devops-center', 'commonFlags');

export const devopsCenterProjectName: OptionFlag<string> = Flags.string({
  char: 'p',
  summary: messages.getMessage('flags.devops-center-project-name.summary'),
  required: true,
});

/**
 * Wait flag
 * This is used to determine how many minutes we are going to stream results before giving back the control of the terminal to the user.
 */
export const wait: OptionFlag<Duration> = Flags.duration({
  unit: 'minutes',
  char: 'w',
  summary: messages.getMessage('flags.wait.summary'),
  description: messages.getMessage('flags.wait.description'),
  defaultValue: 33,
  // Set defaultHelp. This is not needed once sf-plugins-core is updated to 7.1.16 or newer.
  defaultHelp: async () => Promise.resolve(Duration.minutes(33).toString()),
  helpValue: '<minutes>',
  min: 3,
  exclusive: ['async'],
});

/**
 * Custom flag for the target devops center org.
 * Makes this flag required and validates that passed in alias/username corresponds to an authenticated org.
 * If no value is passed in, then it looks for the alias/username set in the --target-devops-center config variable.
 */
export const requiredDoceOrgFlag = OclifFlags.custom({
  char: 'c',
  summary: messages.getMessage('flags.targetDoceOrg.summary'),
  parse: async (input: string | undefined) => getOrgOrThrow(input),
  default: async () => getOrgOrThrow(),
  defaultHelp: async () => getDefaultDevopsCenterUsernameAlias(),
  required: true,
});

/**
 * Target org flag for the `devops` commands.
 * If no value is passed in, it prefers the --target-devops-center config variable over target-org.
 */
export const requiredDoceTargetOrg = (): OptionFlag<Org> =>
  Flags.requiredOrg({
    summary: messages.getMessage('flags.target-org.summary'),
    default: async () => {
      const aliasOrUsername = await getDefaultDoceTargetOrgAlias();
      if (!aliasOrUsername) throw messages.createError('errors.NoDefaultDoceTargetOrg');
      return Org.create({ aliasOrUsername });
    },
    defaultHelp: async () => getDefaultDoceTargetOrgAlias(),
  });

export const jobId: OptionFlag<string | undefined> = Flags.salesforceId({
  char: 'i',
  description: messages.getMessage('flags.job-id.description'),
  summary: messages.getMessage('flags.job-id.summary'),
  exactlyOne: ['use-most-recent', 'job-id'],
});

export const useMostRecent: BooleanFlag<boolean> = Flags.boolean({
  char: 'r',
  description: messages.getMessage('flags.use-most-recent.description'),
  summary: messages.getMessage('flags.use-most-recent.summary'),
  exactlyOne: ['use-most-recent', 'job-id'],
});

export const verbose: BooleanFlag<boolean> = Flags.boolean({
  summary: messages.getMessage('flags.verbose.summary'),
});

export const concise: BooleanFlag<boolean> = Flags.boolean({
  summary: messages.getMessage('flags.concise.summary'),
  exclusive: ['verbose'],
});

/**
 * Helper to get the userneame or alias of the default Devops Center org
 * from the target-devops-center config variable.
 */
export const getDefaultDevopsCenterUsernameAlias = async (): Promise<string | undefined> => {
  const config = await ConfigAggregator.create({ customConfigMeta: ConfigMeta });
  return config.getInfo(ConfigVars.TARGET_DEVOPS_CENTER)?.value?.toString();
};

/**
 * Helper to get the username or alias of the default org for the `devops` commands:
 * the target-devops-center config variable, falling back to target-org.
 */
const getDefaultDoceTargetOrgAlias = async (): Promise<string | undefined> => {
  const config = await ConfigAggregator.create({ customConfigMeta: ConfigMeta });
  return [ConfigVars.TARGET_DEVOPS_CENTER, OrgConfigProperties.TARGET_ORG]
    .map((key) => config.getInfo(key)?.value as string | undefined)
    .find(Boolean);
};

/**
 *
 * @param input alias/username of an org
 * @returns instance of an Org that correspons to the alias/username passed in
 * or to the alias/username set in --target-devops-center config variable.
 */
const getOrgOrThrow = async (input?: string): Promise<Org> => {
  // An empty string (e.g. `--target-devops-center=`) must also fall back to the config variable, so `??` can't be used.
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
  const usernameOrAlias = input ? input : await getDefaultDevopsCenterUsernameAlias();
  if (!usernameOrAlias) {
    throw messages.createError('errors.NoDefaultDoceEnv');
  }
  const org: Org = await Org.create({ aliasOrUsername: usernameOrAlias });
  return org;
};
