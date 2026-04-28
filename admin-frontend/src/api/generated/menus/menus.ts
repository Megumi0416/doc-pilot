import type {
  CreateMenuDTO,
  DeleteMenuParams,
  GetMenuDetailParams,
  RListMenuVO,
  RMenuVO,
  RVoid,
  SortMenuDTO,
  UpdateMenuDTO
} from '../model';

import { customInstance } from '../../custom-instance';
import type { BodyType } from '../../custom-instance';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


  export const getMenus = () => {
/**
 * 创建新菜单
 * @summary 创建菜单
 */
const createMenu = (
    createMenuDTO: BodyType<CreateMenuDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/menus`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: createMenuDTO
    },
      options);
    }
  /**
 * 更新菜单信息
 * @summary 更新菜单
 */
const updateMenu = (
    updateMenuDTO: BodyType<UpdateMenuDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/menus/update`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: updateMenuDTO
    },
      options);
    }
  /**
 * 批量更新菜单排序值
 * @summary 批量排序菜单
 */
const sortMenus = (
    sortMenuDTO: BodyType<SortMenuDTO>,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/menus/sort`, method: 'POST',
      headers: {'Content-Type': 'application/json', },
      data: sortMenuDTO
    },
      options);
    }
  /**
 * 删除菜单及其子菜单
 * @summary 删除菜单
 */
const deleteMenu = (
    params: DeleteMenuParams,
 options?: SecondParameter<typeof customInstance<RVoid>>,) => {
      return customInstance<RVoid>(
      {url: `/api/admin/menus/delete`, method: 'POST',
        params
    },
      options);
    }
  /**
 * 根据当前用户角色获取可见菜单树
 * @summary 获取当前用户菜单树
 */
const getUserMenuTree = (

 options?: SecondParameter<typeof customInstance<RListMenuVO>>,) => {
      return customInstance<RListMenuVO>(
      {url: `/api/admin/menus/user-tree`, method: 'GET'
    },
      options);
    }
  /**
 * 获取所有菜单的树形结构
 * @summary 获取全量菜单树
 */
const getMenuTree = (

 options?: SecondParameter<typeof customInstance<RListMenuVO>>,) => {
      return customInstance<RListMenuVO>(
      {url: `/api/admin/menus/tree`, method: 'GET'
    },
      options);
    }
  /**
 * 获取菜单详情
 * @summary 菜单详情
 */
const getMenuDetail = (
    params: GetMenuDetailParams,
 options?: SecondParameter<typeof customInstance<RMenuVO>>,) => {
      return customInstance<RMenuVO>(
      {url: `/api/admin/menus/detail`, method: 'GET',
        params
    },
      options);
    }
  return {createMenu,updateMenu,sortMenus,deleteMenu,getUserMenuTree,getMenuTree,getMenuDetail}};
export type CreateMenuResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['createMenu']>>>
export type UpdateMenuResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['updateMenu']>>>
export type SortMenusResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['sortMenus']>>>
export type DeleteMenuResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['deleteMenu']>>>
export type GetUserMenuTreeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['getUserMenuTree']>>>
export type GetMenuTreeResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['getMenuTree']>>>
export type GetMenuDetailResult = NonNullable<Awaited<ReturnType<ReturnType<typeof getMenus>['getMenuDetail']>>>
