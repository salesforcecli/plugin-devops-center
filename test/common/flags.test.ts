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

import { expect } from '@oclif/test';
import { assert } from 'chai';
import sinon from 'sinon';
import { Parser } from '@oclif/core';
import { ConfigAggregator, Org, OrgConfigProperties } from '@salesforce/core';
import { Duration } from '@salesforce/kit';
import { ConfigVars } from '../../src/configMeta.js';
import {
  requiredDoceOrgFlag,
  requiredDoceTargetOrg,
  wait,
  verbose,
  concise,
  getDefaultDevopsCenterUsernameAlias,
} from '../../src/common/flags/flags.js';
import { async } from '../../src/common/flags/promote/promoteFlags.js';

const TARGET_DEVOPS_CENTER_ALIAS = 'target-devops-center';
const MOCK_TARGET_DEVOPS_CENTER = {
  id: '1',
  getOrgId() {
    return '1';
  },
  getAlias(): string {
    return TARGET_DEVOPS_CENTER_ALIAS;
  },
};
const MOCK_DOCE_ORG = {
  id: '2',
  getOrgId() {
    return '2';
  },
  getAlias() {
    return 'doce-org';
  },
};

describe('requiredDoceOrgFlag', () => {
  let sandbox: sinon.SinonSandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sandbox.restore();
  });

  it('returns the org that corresponds to the alias set in --target-devops-center config variable', async () => {
    sandbox
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .stub(Org, 'create' as any)
      .withArgs({ aliasOrUsername: MOCK_TARGET_DEVOPS_CENTER.getAlias() })
      .returns(MOCK_TARGET_DEVOPS_CENTER)
      .withArgs({ aliasOrUsername: MOCK_DOCE_ORG.getAlias() })
      .returns(MOCK_DOCE_ORG);

    // mock config var --target-devops-center
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: TARGET_DEVOPS_CENTER_ALIAS,
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });

    // value for the flag is not provided
    const out = await Parser.parse(['--requiredDoceOrg='], {
      flags: { requiredDoceOrg: requiredDoceOrgFlag() },
    });

    expect(out.flags.requiredDoceOrg).to.deep.equal(MOCK_TARGET_DEVOPS_CENTER);
  });

  it('returns the org that correpsonds to the alias provided and that overides the --target-devops-center org', async () => {
    sandbox
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .stub(Org, 'create' as any)
      .withArgs({ aliasOrUsername: MOCK_TARGET_DEVOPS_CENTER.getAlias() })
      .returns(MOCK_TARGET_DEVOPS_CENTER)
      .withArgs({ aliasOrUsername: MOCK_DOCE_ORG.getAlias() })
      .returns(MOCK_DOCE_ORG);

    // mock config var --target-devops-center
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: TARGET_DEVOPS_CENTER_ALIAS,
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });

    const out = await Parser.parse([`--requiredDoceOrg=${MOCK_DOCE_ORG.getAlias()}`], {
      flags: { requiredDoceOrg: requiredDoceOrgFlag() },
    });

    expect(out.flags.requiredDoceOrg).to.deep.equal(MOCK_DOCE_ORG);
  });

  it('fails when no value is provided and the --target-devops-center config var is not set', async () => {
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: null,
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });
    try {
      await Parser.parse(['--requiredDoceOrg='], {
        flags: { requiredDoceOrg: requiredDoceOrgFlag() },
      });
      assert.fail('This should have failed');
    } catch (err) {
      expect((err as Error).message).to.include(
        'Before you run a DevOps Center CLI command, you must first use one of the "org login" commands to authorize the org in which DevOps Center is installed. Then, when you run a DevOps Center command, be sure that you specify the DevOps Center org username with the "--devops-center-username" flag. Alternatively, you can set the "target-devops-center" configuration variable to the username with the "config set" command.'
      );
    }
  });

  it('fails when an invalid alias is provided and the --target-devops-center config var is not set', async () => {
    const invalidAlias = 'invalidAlias';
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: null,
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });
    try {
      await Parser.parse([`--requiredDoceOrg=${invalidAlias}`], {
        flags: { requiredDoceOrg: requiredDoceOrgFlag() },
      });
      assert.fail('This should have failed');
    } catch (err) {
      expect((err as Error).message).to.include(`No authorization information found for ${invalidAlias}`);
    }
  });

  it('fails when no alias is provided and the --target-devops-center config var is set but invalid', async () => {
    const invalidTargetDevopsCenter = 'invalid-target-devops-center';
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: 'invalid-target-devops-center',
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });
    try {
      await Parser.parse(['--requiredDoceOrg='], {
        flags: { requiredDoceOrg: requiredDoceOrgFlag() },
      });
      assert.fail('This should have failed');
    } catch (err) {
      expect((err as Error).message).to.include(`No authorization information found for ${invalidTargetDevopsCenter}`);
    }
  });

  it('returns the value of the target-devops-center config variable', async () => {
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: TARGET_DEVOPS_CENTER_ALIAS,
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });
    const defaultDoceAlias = await getDefaultDevopsCenterUsernameAlias();
    expect(defaultDoceAlias).to.equal(TARGET_DEVOPS_CENTER_ALIAS);
  });

  it('returns undefined when there is not a target-devops-center config variable', async () => {
    sandbox.stub(ConfigAggregator.prototype, 'getInfo').returns({
      value: null,
      key: ConfigVars.TARGET_DEVOPS_CENTER,
      isLocal: () => false,
      isGlobal: () => true,
      isEnvVar: () => false,
    });
    const defaultDoceAlias = await getDefaultDevopsCenterUsernameAlias();
    expect(defaultDoceAlias).to.equal(undefined);
  });
});

describe('requiredDoceTargetOrg', () => {
  const TARGET_ORG_ALIAS = 'target-org';
  const MOCK_TARGET_ORG = { id: '3', getAlias: () => TARGET_ORG_ALIAS };
  let sandbox: sinon.SinonSandbox;

  // mock the target-devops-center and target-org config vars
  const stubConfig = (doceAlias?: string, targetOrgAlias?: string): void => {
    const getInfo = sandbox.stub(ConfigAggregator.prototype, 'getInfo');
    getInfo
      .withArgs(ConfigVars.TARGET_DEVOPS_CENTER)
      .returns({ key: ConfigVars.TARGET_DEVOPS_CENTER, value: doceAlias } as never);
    getInfo
      .withArgs(OrgConfigProperties.TARGET_ORG)
      .returns({ key: OrgConfigProperties.TARGET_ORG, value: targetOrgAlias } as never);
  };
  const parse = async (argv: string[] = []): Promise<unknown> =>
    (await Parser.parse(argv, { flags: { 'target-org': requiredDoceTargetOrg() } })).flags['target-org'];

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    // unknown aliases call through to the real Org.create
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const create = sandbox.stub(Org, 'create' as any).callThrough();
    create.withArgs({ aliasOrUsername: TARGET_DEVOPS_CENTER_ALIAS }).returns(MOCK_TARGET_DEVOPS_CENTER);
    create.withArgs({ aliasOrUsername: TARGET_ORG_ALIAS }).returns(MOCK_TARGET_ORG);
    create.withArgs({ aliasOrUsername: MOCK_DOCE_ORG.getAlias() }).returns(MOCK_DOCE_ORG);
  });

  afterEach(() => {
    sandbox.restore();
  });

  it('prefers the target-devops-center config var over target-org', async () => {
    stubConfig(TARGET_DEVOPS_CENTER_ALIAS, TARGET_ORG_ALIAS);
    expect(await parse()).to.equal(MOCK_TARGET_DEVOPS_CENTER);
  });

  it('falls back to the target-org config var when target-devops-center is not set', async () => {
    stubConfig(undefined, TARGET_ORG_ALIAS);
    expect(await parse()).to.equal(MOCK_TARGET_ORG);
  });

  it('uses the --target-org flag value over both config vars', async () => {
    stubConfig(TARGET_DEVOPS_CENTER_ALIAS, TARGET_ORG_ALIAS);
    expect(await parse([`--target-org=${MOCK_DOCE_ORG.getAlias()}`])).to.equal(MOCK_DOCE_ORG);
  });

  it('fails when no value is passed in and neither config var is set', async () => {
    stubConfig();
    try {
      await parse();
      assert.fail('This should have failed');
    } catch (err) {
      expect((err as Error).name).to.equal('NoDefaultDoceTargetOrgError');
    }
  });

  it('fails when the target-devops-center config var is set but invalid, without falling back to target-org', async () => {
    stubConfig('invalid-target-devops-center', TARGET_ORG_ALIAS);
    try {
      await parse();
      assert.fail('This should have failed');
    } catch (err) {
      expect((err as Error).message).to.include('No authorization information found for invalid-target-devops-center');
    }
  });
});

describe('waitFlag', () => {
  it('errors when input value < min value(3)', async () => {
    try {
      // wrong value provided < 3
      await Parser.parse(['--wait=0'], {
        flags: { wait },
      });
    } catch (err) {
      expect((err as Error).message).to.include('The value must be at least 3.');
    }
  });

  it('returns the correct value ', async () => {
    const out = await Parser.parse(['--wait=4'], {
      flags: { wait },
    });
    expect(out.flags.wait).to.deep.equal(Duration.minutes(4));
  });

  it('returns the default value ', async () => {
    const out = await Parser.parse([], {
      flags: { wait },
    });
    expect(out.flags.wait).to.deep.equal(Duration.minutes(33));
  });

  it('wait and async flags are mutually exclusive', async () => {
    try {
      // wrong value provided < 3
      await Parser.parse(['--wait=4', '--async'], {
        flags: { wait, async },
      });
    } catch (err) {
      expect((err as Error).message).to.include('--async=true cannot also be provided when using --wait');
    }
  });

  it('verbose and concise flags are mutually exclusive', async () => {
    try {
      // wrong value provided < 3
      await Parser.parse(['--verbose', '--concise'], {
        flags: { verbose, concise },
      });
    } catch (err) {
      expect((err as Error).message).to.include('--verbose=true cannot also be provided when using --concise');
    }
  });
});
