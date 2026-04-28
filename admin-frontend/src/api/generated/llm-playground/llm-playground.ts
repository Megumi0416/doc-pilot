import type {
  LlmPlaygroundStreamDTO,
  StreamingResponseBody
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getLlmPlayground = () => {
/**
 * @summary 模型 Playground 流式对话
 */
const streamLlmPlaygroundChat = (
    llmPlaygroundStreamDTO: BodyType<LlmPlaygroundStreamDTO>,
 options?: SecondParameter<typeof customInstance<StreamingResponseBody>>,) => {
      return customInstance<StreamingResponseBody>(
      {url: `/api/admin/llm/playground/stream`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: llmPlaygroundStreamDTO
    },
      options);
    }
  return {streamLlmPlaygroundChat}};
export type StreamLlmPlaygroundChatResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getLlmPlayground>['streamLlmPlaygroundChat']>>>
