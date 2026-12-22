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

import { Messages, Org } from '@salesforce/core';
import { SfCommand, Flags } from '@salesforce/sf-plugins-core';
import { requiredDoceTargetOrg } from '../../../common/flags/flags.js';
import { listPipelines, PipelineListResult } from '../../../utils/listPipelines.js';

Messages.importMessagesDirectoryFromMetaUrl(import.meta.url);
const messages = Messages.loadMessages('@salesforce/plugin-devops-center', 'devops.pipeline.list');
const commonErrorMessages = Messages.loadMessages('@salesforce/plugin-devops-center', 'commonErrors');

export default class DevopsPipelineList extends SfCommand<PipelineListResult> {
  public static readonly summary = messages.getMessage('summary');
  public static readonly description = messages.getMessage('description');
  public static readonly examples = messages.getMessages('examples');

  public static readonly flags = {
    'target-org': requiredDoceTargetOrg(),
    'api-version': Flags.orgApiVersion(),
  };

  public async run(): Promise<PipelineListResult> {
    const { flags } = await this.parse(DevopsPipelineList);
    const org: Org = flags['target-org'];
    const connection = org.getConnection(flags['api-version']);

    let result: PipelineListResult;
    try {
      result = await listPipelines(connection);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      if (errMsg.includes('sObject type') && errMsg.includes('is not supported')) {
        this.error(commonErrorMessages.getMessage('error.DevopsCenterNotEnabled'));
      }
      throw error;
    }

    if (result.pipelines.length === 0) {
      this.log('No DevOps Center pipelines found in this org.');
    } else {
      this.styledHeader('DevOps Center Pipelines');
      this.table({
        data: result.pipelines,
        columns: ['Id', 'Name', 'Description', 'IsActive'],
      });
    }

    return result;
  }
}
