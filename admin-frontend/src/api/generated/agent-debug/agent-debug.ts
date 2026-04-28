import type {
  AgentChatStreamDTO,
  AgentConnectionDTO,
  AgentCreateConversationDTO,
  AgentDeleteConversationDTO,
  GetAgentConversationDetailParams,
  ListAgentConversationsParams,
  RAgentConnectionCheckVO,
  RAgentConversationDetailVO,
  RAgentConversationSummaryVO,
  RListAgentConversationSummaryVO,
  RListAgentModelVO,
  RVoid,
  StreamingResponseBody
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getAgentDebug = () => {
/**
 * @summary 删除Agent会话
 */
const deleteAgentConversation = (
    agentDeleteConversationDTO: BodyType<AgentDeleteConversationDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/agent/conversation/delete`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentDeleteConversationDTO
    },
      options);
    }
  /**
 * @summary 创建Agent会话
 */
const createAgentConversation = (
    agentCreateConversationDTO: BodyType<AgentCreateConversationDTO>,
 options?: SecondParameter<typeof customInstance<RAgentConversationSummaryVO>>,) => {
      return customInstance<RAgentConversationSummaryVO>(
      {url: `/api/admin/agent/conversation/create`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentCreateConversationDTO
    },
      options);
    }
  /**
 * @summary Agent模型列表
 */
const listAgentModels = (
    agentConnectionDTO: BodyType<AgentConnectionDTO>,
 options?: SecondParameter<typeof customInstance<RListAgentModelVO>>,) => {
      return customInstance<RListAgentModelVO>(
      {url: `/api/admin/agent/connection/models`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentConnectionDTO
    },
      options);
    }
  /**
 * @summary 检测Agent连接
 */
const checkAgentConnection = (
    agentConnectionDTO: BodyType<AgentConnectionDTO>,
 options?: SecondParameter<typeof customInstance<RAgentConnectionCheckVO>>,) => {
      return customInstance<RAgentConnectionCheckVO>(
      {url: `/api/admin/agent/connection/check`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentConnectionDTO
    },
      options);
    }
  /**
 * @summary Agent流式对话
 */
const streamAgentChat = (
    agentChatStreamDTO: BodyType<AgentChatStreamDTO>,
 options?: SecondParameter<typeof customInstance<StreamingResponseBody>>,) => {
      return customInstance<StreamingResponseBody>(
      {url: `/api/admin/agent/chat/stream`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: agentChatStreamDTO
    },
      options);
    }
  /**
 * @summary Agent会话列表
 */
const listAgentConversations = (
    params?: ListAgentConversationsParams,
 options?: SecondParameter<typeof customInstance<RListAgentConversationSummaryVO>>,) => {
      return customInstance<RListAgentConversationSummaryVO>(
      {url: `/api/admin/agent/conversations`, method: 'GET',
        params
    },
      options);
    }
  /**
 * @summary Agent会话详情
 */
const getAgentConversationDetail = (
    params: GetAgentConversationDetailParams,
 options?: SecondParameter<typeof customInstance<RAgentConversationDetailVO>>,) => {
      return customInstance<RAgentConversationDetailVO>(
      {url: `/api/admin/agent/conversation/detail`, method: 'GET',
        params
    },
      options);
    }
  return {deleteAgentConversation,createAgentConversation,listAgentModels,checkAgentConnection,streamAgentChat,listAgentConversations,getAgentConversationDetail}};
export type DeleteAgentConversationResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['deleteAgentConversation']>>>
export type CreateAgentConversationResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['createAgentConversation']>>>
export type ListAgentModelsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['listAgentModels']>>>
export type CheckAgentConnectionResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['checkAgentConnection']>>>
export type StreamAgentChatResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['streamAgentChat']>>>
export type ListAgentConversationsResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['listAgentConversations']>>>
export type GetAgentConversationDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getAgentDebug>['getAgentConversationDetail']>>>
