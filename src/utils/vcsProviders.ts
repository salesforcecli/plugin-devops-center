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

/**
 * Where a repository owner is read from: 'connectApi' is the owner returned by
 * GET /connect/devops/vcs/{vcsType}; 'repository' is SourceCodeRepository.RepositoryOwner.
 */
export type RepoOwnerSource = 'connectApi' | 'repository';

type VcsProviderEntry = {
  /** Value used for --repo-type and returned as repoType in command output. */
  key: string;
  /** Provider name shown in messages. */
  label: string;
  /** Owner of a repository created with --create-repo, as described in messages. */
  ownerLabel: string;
  /** Value used in Connect API paths, such as /connect/devops/vcs/{vcsType}. */
  vcsType: string;
  /** Hosts matched in a repository URL to detect the provider. */
  hosts: readonly string[];
  /** Other SourceCodeRepository.Provider values that map to this provider. */
  aliases?: readonly string[];
  /** Owner sources to try, in priority order, when building a repository URL. */
  ownerSources: readonly RepoOwnerSource[];
  /** Flag that names the owner of a repository created with --create-repo. */
  createRepoOwnerFlag: 'repo-owner' | 'bitbucket-workspace';
  /** Builds the browser URL of a repository. */
  repoUrl: (repo: { owner: string; name: string }) => string;
};

/**
 * Supported VCS providers. Commands and utilities read provider behavior from this list
 * instead of checking provider names.
 *
 * To add a provider, add an entry here. URL detection, the --repo-type values, the related
 * messages, the owner lookup and repository URLs all follow from the entry, and the tests in
 * test/utils/vcsProviders.test.ts run against every entry. DevOps Center must also support the
 * provider; until it does, pipeline create reports VcsProviderNotEnabled.
 */
const PROVIDERS = [
  {
    key: 'github',
    label: 'GitHub',
    ownerLabel: 'GitHub organization or user',
    vcsType: 'GITHUB',
    hosts: ['github.com'],
    ownerSources: ['connectApi', 'repository'],
    createRepoOwnerFlag: 'repo-owner',
    repoUrl: ({ owner, name }): string => `https://github.com/${owner}/${name}`,
  },
  {
    key: 'bitbucket',
    label: 'Bitbucket',
    ownerLabel: 'Bitbucket workspace',
    vcsType: 'BITBUCKET',
    hosts: ['bitbucket.org'],
    aliases: ['bitbucketcloud'],
    ownerSources: ['repository', 'connectApi'],
    createRepoOwnerFlag: 'bitbucket-workspace',
    repoUrl: ({ owner, name }): string => `https://bitbucket.org/${owner}/${name}`,
  },
  {
    key: 'gitlab',
    label: 'GitLab',
    ownerLabel: 'GitLab namespace path of the user, group, or subgroup',
    vcsType: 'GITLAB',
    hosts: ['gitlab.com'],
    // The Connect API returns the GitLab username, not the namespace that owns the repository.
    ownerSources: ['repository'],
    createRepoOwnerFlag: 'repo-owner',
    // The owner is the full namespace path, such as my-group/team-a, so it isn't encoded.
    repoUrl: ({ owner, name }): string => `https://gitlab.com/${owner}/${name}`,
  },
] as const satisfies readonly VcsProviderEntry[];

export type VcsType = (typeof PROVIDERS)[number]['vcsType'];

export type VcsProvider = VcsProviderEntry & { vcsType: VcsType };

export const VCS_PROVIDERS: readonly VcsProvider[] = PROVIDERS;

export function getVcsProviderKeys(): string[] {
  return VCS_PROVIDERS.map((provider) => provider.key);
}

/**
 * Lowercases a SourceCodeRepository.Provider value and maps aliases to the provider key.
 * Unknown providers are returned lowercased.
 */
export function normalizeProvider(provider: string | null | undefined): string | undefined {
  if (!provider) return undefined;
  const normalized = provider.toLowerCase();
  const match = VCS_PROVIDERS.find((p) => p.aliases?.includes(normalized));
  return match ? match.key : normalized;
}

export function getVcsProvider(provider: string | null | undefined): VcsProvider | undefined {
  const key = normalizeProvider(provider);
  return VCS_PROVIDERS.find((p) => p.key === key);
}

export function detectVcsProvider(repoUrl: string): VcsProvider | undefined {
  const lower = repoUrl.toLowerCase();
  return VCS_PROVIDERS.find((p) => p.hosts.some((host) => lower.includes(host)));
}
