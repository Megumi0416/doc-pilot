package com.docpilot.admin.service;

import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.dto.CreateFrontUserDTO;
import com.docpilot.admin.model.dto.ResetFrontUserPasswordDTO;
import com.docpilot.admin.model.dto.UpdateFrontUserDTO;
import com.docpilot.admin.model.dto.UpdateFrontUserStatusDTO;
import com.docpilot.admin.model.vo.FrontUserDetailVO;
import com.docpilot.admin.model.vo.FrontUserOAuthBindingVO;
import com.docpilot.admin.model.vo.FrontUserVO;

import java.util.List;

public interface FrontUserAdminService {

    Page<FrontUserVO> listFrontUsers(Integer pageNum, Integer pageSize, String keyword, Integer status, String provider);

    FrontUserDetailVO getFrontUserDetail(Long id);

    List<FrontUserOAuthBindingVO> listOAuthBindings(Long userId);

    FrontUserVO createFrontUser(CreateFrontUserDTO dto);

    FrontUserVO updateFrontUser(Long id, UpdateFrontUserDTO dto);

    void updateFrontUserStatus(Long id, UpdateFrontUserStatusDTO dto);

    void resetFrontUserPassword(Long id, ResetFrontUserPasswordDTO dto);

    void deleteFrontUser(Long id);

    void deleteFrontUsers(List<Long> ids);
}
