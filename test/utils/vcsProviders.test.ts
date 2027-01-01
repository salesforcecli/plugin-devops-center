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
import {
  VCS_PROVIDERS,
  detectVcsProvider,
  getVcsProvider,
  getVcsProviderKeys,
  normalizeProvider,
} from '../../src/utils/vcsProviders.js';

describe('vcsProviders', () => {
  describe('VCS_PROVIDERS', () => {
    it('has a unique key, vcsType, and hosts for every provider', () => {
      const keys = VCS_PROVIDERS.map((p) => p.key);
      const vcsTypes = VCS_PROVIDERS.map((p) => p.vcsType);
      const hosts = VCS_PROVIDERS.flatMap((p) => p.hosts);
      expect(new Set(keys).size).to.equal(keys.length);
      expect(new Set(vcsTypes).size).to.equal(vcsTypes.length);
      expect(new Set(hosts).size).to.equal(hosts.length);
    });

    it('keeps the existing --repo-type values first and in order', () => {
      expect(getVcsProviderKeys().slice(0, 2)).to.deep.equal(['github', 'bitbucket']);
      expect(getVcsProviderKeys()).to.include('gitlab');
    });

    for (const provider of VCS_PROVIDERS) {
      describe(provider.key, () => {
        it('has labels and owner sources', () => {
          expect(provider.label).to.not.be.empty;
          expect(provider.ownerLabel).to.not.be.empty;
          expect(provider.ownerSources).to.not.be.empty;
        });

        it('detects its own repository URLs', () => {
          const url = provider.repoUrl({ owner: 'owner', name: 'repo' });
          expect(detectVcsProvider(url)?.key).to.equal(provider.key);
          expect(detectVcsProvider(`${url}.git`)?.key).to.equal(provider.key);
        });

        it('is found by its stored Provider value and aliases', () => {
          expect(getVcsProvider(provider.vcsType)?.key).to.equal(provider.key);
          expect(normalizeProvider(provider.vcsType)).to.equal(provider.key);
          for (const alias of provider.aliases ?? []) {
            expect(getVcsProvider(alias.toUpperCase())?.key).to.equal(provider.key);
          }
        });
      });
    }
  });

  describe('normalizeProvider', () => {
    it('lowercases provider values', () => {
      expect(normalizeProvider('GITHUB')).to.equal('github');
      expect(normalizeProvider('GitLab')).to.equal('gitlab');
    });

    it('maps the bitbucketcloud alias to bitbucket', () => {
      expect(normalizeProvider('BitbucketCloud')).to.equal('bitbucket');
    });

    it('returns unknown providers lowercased', () => {
      expect(normalizeProvider('SomeVcs')).to.equal('somevcs');
    });

    it('returns undefined for empty values', () => {
      expect(normalizeProvider(null)).to.be.undefined;
      expect(normalizeProvider('')).to.be.undefined;
    });
  });

  describe('getVcsProvider', () => {
    it('finds a provider by stored Provider value', () => {
      expect(getVcsProvider('GITLAB')?.vcsType).to.equal('GITLAB');
      expect(getVcsProvider('bitbucketcloud')?.key).to.equal('bitbucket');
    });

    it('returns undefined for unknown providers', () => {
      expect(getVcsProvider('somevcs')).to.be.undefined;
    });
  });

  describe('detectVcsProvider', () => {
    it('detects a GitLab subgroup URL', () => {
      expect(detectVcsProvider('https://gitlab.com/my-group/team-a/myrepo.git')?.key).to.equal('gitlab');
    });

    it('detects SSH URLs', () => {
      expect(detectVcsProvider('git@github.com:myorg/myrepo.git')?.key).to.equal('github');
    });
  });
});
