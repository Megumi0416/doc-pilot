package com.docpilot.domain.credit.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.docpilot.domain.credit.model.entity.CreditTransaction;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface CreditTransactionMapper extends BaseMapper<CreditTransaction> {
}
