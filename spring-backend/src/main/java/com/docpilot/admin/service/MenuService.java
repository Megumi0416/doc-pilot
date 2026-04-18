package com.docpilot.admin.service;

import com.docpilot.admin.model.dto.CreateMenuDTO;
import com.docpilot.admin.model.dto.SortMenuDTO;
import com.docpilot.admin.model.dto.UpdateMenuDTO;
import com.docpilot.admin.model.vo.MenuVO;
import com.docpilot.admin.model.vo.RoleMenuVO;
import com.docpilot.admin.model.vo.UserMenuOverviewVO;

import java.util.List;

public interface MenuService {

    List<MenuVO> getMenuTree();

    List<MenuVO> getUserMenuTree(Long userId);

    MenuVO getMenuById(Long id);

    void createMenu(CreateMenuDTO dto);

    void updateMenu(Long id, UpdateMenuDTO dto);

    void deleteMenu(Long id);

    void sortMenus(List<SortMenuDTO.SortMenuDTOItem> items);

    RoleMenuVO getRoleMenus(Long roleId);

    void syncRoleMenus(Long roleId, List<Long> menuIds);

    UserMenuOverviewVO getUserMenuOverview(Long userId);
}
