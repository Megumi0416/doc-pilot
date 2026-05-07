package com.docpilot.admin.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.docpilot.admin.model.vo.agent.AgentUsageByInstanceVO;
import com.docpilot.admin.model.vo.agent.AgentUsageByModelVO;
import com.docpilot.admin.model.vo.agent.AgentUsageDailyTrendVO;
import com.docpilot.admin.model.vo.agent.AgentUsageDetailVO;
import com.docpilot.admin.model.vo.agent.AgentUsageOverviewVO;
import com.docpilot.admin.service.AgentUsageStatsService;
import com.docpilot.domain.agent.mapper.AgentInstanceMapper;
import com.docpilot.domain.agent.mapper.AgentResponseUsageMapper;
import com.docpilot.domain.agent.model.entity.AgentInstance;
import com.docpilot.domain.agent.model.entity.AgentResponseUsage;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AgentUsageStatsServiceImpl implements AgentUsageStatsService {

    private static final String DEFAULT_OWNER_TYPE = "ADMIN";
    private static final int DEFAULT_RANGE_DAYS = 30;
    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 200;

    private final AgentResponseUsageMapper agentResponseUsageMapper;
    private final AgentInstanceMapper agentInstanceMapper;

    @Override
    public AgentUsageOverviewVO getOverview(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId, String model) {
        DateRange range = resolveRange(startDate, endDate);
        QueryWrapper<AgentResponseUsage> query = baseAggregationQuery(range, ownerType, agentInstanceId, model)
            .select(
                "COUNT(DISTINCT conversation_id) AS conversation_count",
                "COUNT(*) AS message_count",
                "COALESCE(SUM(input_tokens), 0) AS total_input_tokens",
                "COALESCE(SUM(output_tokens), 0) AS total_output_tokens",
                "COALESCE(SUM(cache_read_tokens), 0) AS total_cache_read_tokens",
                "COALESCE(SUM(cache_write_tokens), 0) AS total_cache_write_tokens",
                "COALESCE(SUM(reasoning_tokens), 0) AS total_reasoning_tokens",
                "COALESCE(SUM(total_tokens), 0) AS total_tokens",
                "COALESCE(SUM(total_credits), 0) AS total_credits"
            );
        Map<String, Object> row = agentResponseUsageMapper.selectMaps(query).stream()
            .findFirst()
            .orElse(Collections.emptyMap());

        AgentUsageOverviewVO vo = new AgentUsageOverviewVO();
        vo.setConversationCount(readLong(row, "conversation_count", "conversationcount"));
        vo.setMessageCount(readLong(row, "message_count", "messagecount"));
        vo.setTotalInputTokens(readLong(row, "total_input_tokens", "totalinputtokens"));
        vo.setTotalOutputTokens(readLong(row, "total_output_tokens", "totaloutputtokens"));
        vo.setTotalCacheReadTokens(readLong(row, "total_cache_read_tokens", "totalcachereadtokens"));
        vo.setTotalCacheWriteTokens(readLong(row, "total_cache_write_tokens", "totalcachewritetokens"));
        vo.setTotalReasoningTokens(readLong(row, "total_reasoning_tokens", "totalreasoningtokens"));
        vo.setTotalTokens(readLong(row, "total_tokens", "totaltokens"));
        vo.setTotalCredits(readDecimal(row, "total_credits", "totalcredits"));
        return vo;
    }

    @Override
    public List<AgentUsageDailyTrendVO> getDailyTrend(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId, String model) {
        DateRange range = resolveRange(startDate, endDate);
        QueryWrapper<AgentResponseUsage> query = baseAggregationQuery(range, ownerType, agentInstanceId, model)
            .select(
                "DATE(create_time) AS day",
                "COUNT(*) AS message_count",
                "COALESCE(SUM(total_tokens), 0) AS total_tokens",
                "COALESCE(SUM(total_credits), 0) AS total_credits"
            )
            .groupBy("DATE(create_time)")
            .orderByAsc("DATE(create_time)");

        List<Map<String, Object>> rows = agentResponseUsageMapper.selectMaps(query);
        Map<LocalDate, AgentUsageDailyTrendVO> bucketed = new LinkedHashMap<>();
        for (LocalDate cursor = range.start(); !cursor.isAfter(range.endInclusive()); cursor = cursor.plusDays(1)) {
            AgentUsageDailyTrendVO empty = new AgentUsageDailyTrendVO();
            empty.setDate(cursor);
            empty.setMessageCount(0L);
            empty.setTotalTokens(0L);
            empty.setTotalCredits(BigDecimal.ZERO);
            bucketed.put(cursor, empty);
        }
        for (Map<String, Object> row : rows) {
            LocalDate day = readLocalDate(row, "day");
            if (day == null || !bucketed.containsKey(day)) {
                continue;
            }
            AgentUsageDailyTrendVO vo = bucketed.get(day);
            vo.setMessageCount(readLong(row, "message_count", "messagecount"));
            vo.setTotalTokens(readLong(row, "total_tokens", "totaltokens"));
            vo.setTotalCredits(readDecimal(row, "total_credits", "totalcredits"));
        }
        return new ArrayList<>(bucketed.values());
    }

    @Override
    public List<AgentUsageByModelVO> getByModel(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId) {
        DateRange range = resolveRange(startDate, endDate);
        QueryWrapper<AgentResponseUsage> query = baseAggregationQuery(range, ownerType, agentInstanceId, null)
            .select(
                "model_name_snapshot AS model",
                "COUNT(*) AS message_count",
                "COALESCE(SUM(input_tokens), 0) AS total_input_tokens",
                "COALESCE(SUM(output_tokens), 0) AS total_output_tokens",
                "COALESCE(SUM(total_tokens), 0) AS total_tokens",
                "COALESCE(SUM(total_credits), 0) AS total_credits"
            )
            .groupBy("model_name_snapshot")
            .orderByDesc("total_credits");

        return agentResponseUsageMapper.selectMaps(query).stream()
            .map(row -> {
                AgentUsageByModelVO vo = new AgentUsageByModelVO();
                vo.setModel(readString(row, "model"));
                vo.setMessageCount(readLong(row, "message_count", "messagecount"));
                vo.setTotalInputTokens(readLong(row, "total_input_tokens", "totalinputtokens"));
                vo.setTotalOutputTokens(readLong(row, "total_output_tokens", "totaloutputtokens"));
                vo.setTotalTokens(readLong(row, "total_tokens", "totaltokens"));
                vo.setTotalCredits(readDecimal(row, "total_credits", "totalcredits"));
                return vo;
            })
            .toList();
    }

    @Override
    public List<AgentUsageByInstanceVO> getByInstance(LocalDate startDate, LocalDate endDate, String ownerType, String model) {
        DateRange range = resolveRange(startDate, endDate);
        QueryWrapper<AgentResponseUsage> query = baseAggregationQuery(range, ownerType, null, model)
            .select(
                "agent_instance_id AS agent_instance_id",
                "COUNT(*) AS message_count",
                "COALESCE(SUM(total_tokens), 0) AS total_tokens",
                "COALESCE(SUM(total_credits), 0) AS total_credits"
            )
            .groupBy("agent_instance_id")
            .orderByDesc("total_credits");

        List<Map<String, Object>> rows = agentResponseUsageMapper.selectMaps(query);
        List<Long> instanceIds = rows.stream()
            .map(row -> readNullableLong(row, "agent_instance_id", "agentinstanceid"))
            .filter(Objects::nonNull)
            .distinct()
            .toList();
        Map<Long, String> nameMap = instanceIds.isEmpty()
            ? Collections.emptyMap()
            : agentInstanceMapper.selectList(new LambdaQueryWrapper<AgentInstance>()
                .select(AgentInstance::getId, AgentInstance::getName)
                .in(AgentInstance::getId, instanceIds))
                .stream()
                .collect(Collectors.toMap(AgentInstance::getId, AgentInstance::getName));

        return rows.stream()
            .map(row -> {
                AgentUsageByInstanceVO vo = new AgentUsageByInstanceVO();
                Long instanceId = readNullableLong(row, "agent_instance_id", "agentinstanceid");
                vo.setAgentInstanceId(instanceId);
                vo.setAgentInstanceName(instanceId == null ? null : nameMap.get(instanceId));
                vo.setMessageCount(readLong(row, "message_count", "messagecount"));
                vo.setTotalTokens(readLong(row, "total_tokens", "totaltokens"));
                vo.setTotalCredits(readDecimal(row, "total_credits", "totalcredits"));
                return vo;
            })
            .toList();
    }

    @Override
    public Page<AgentUsageDetailVO> listDetails(LocalDate startDate, LocalDate endDate, String ownerType, Long agentInstanceId, String model, Integer pageNum, Integer pageSize) {
        DateRange range = resolveRange(startDate, endDate);
        int normalizedPage = pageNum == null || pageNum < 1 ? 1 : pageNum;
        int normalizedSize = pageSize == null || pageSize < 1 ? DEFAULT_PAGE_SIZE : Math.min(pageSize, MAX_PAGE_SIZE);

        LambdaQueryWrapper<AgentResponseUsage> query = new LambdaQueryWrapper<AgentResponseUsage>()
            .eq(AgentResponseUsage::getIsDeleted, 0)
            .eq(AgentResponseUsage::getOwnerType, normalizeOwnerType(ownerType))
            .ge(AgentResponseUsage::getCreateTime, range.startTime())
            .lt(AgentResponseUsage::getCreateTime, range.endExclusiveTime())
            .orderByDesc(AgentResponseUsage::getCreateTime);
        if (agentInstanceId != null) {
            query.eq(AgentResponseUsage::getAgentInstanceId, agentInstanceId);
        }
        String normalizedModel = normalize(model);
        if (normalizedModel != null) {
            query.eq(AgentResponseUsage::getModelNameSnapshot, normalizedModel);
        }

        Page<AgentResponseUsage> page = new Page<>(normalizedPage, normalizedSize);
        Page<AgentResponseUsage> result = agentResponseUsageMapper.selectPage(page, query);

        Page<AgentUsageDetailVO> voPage = new Page<>(result.getCurrent(), result.getSize(), result.getTotal());
        voPage.setRecords(result.getRecords().stream().map(this::toDetailVO).toList());
        return voPage;
    }

    private AgentUsageDetailVO toDetailVO(AgentResponseUsage usage) {
        AgentUsageDetailVO vo = new AgentUsageDetailVO();
        vo.setId(usage.getId());
        vo.setConversationId(usage.getConversationId());
        vo.setOwnerType(usage.getOwnerType());
        vo.setOwnerId(usage.getOwnerId());
        vo.setAgentInstanceId(usage.getAgentInstanceId());
        vo.setAgentInstanceNameSnapshot(usage.getAgentInstanceNameSnapshot());
        vo.setModel(usage.getModelNameSnapshot() != null ? usage.getModelNameSnapshot() : usage.getModel());
        vo.setInputTokens(usage.getInputTokens());
        vo.setOutputTokens(usage.getOutputTokens());
        vo.setCacheReadTokens(usage.getCacheReadTokens());
        vo.setCacheWriteTokens(usage.getCacheWriteTokens());
        vo.setTotalTokens(usage.getTotalTokens());
        vo.setInputCredits(usage.getInputCredits());
        vo.setOutputCredits(usage.getOutputCredits());
        vo.setCacheReadCredits(usage.getCacheReadCredits());
        vo.setCacheWriteCredits(usage.getCacheWriteCredits());
        vo.setTotalCredits(usage.getTotalCredits());
        vo.setUsageStatus(usage.getUsageStatus());
        vo.setBillingStatus(usage.getBillingStatus());
        vo.setCreateTime(usage.getCreateTime());
        return vo;
    }

    private QueryWrapper<AgentResponseUsage> baseAggregationQuery(DateRange range, String ownerType, Long agentInstanceId, String model) {
        QueryWrapper<AgentResponseUsage> query = new QueryWrapper<>();
        query.eq("is_deleted", 0)
            .eq("owner_type", normalizeOwnerType(ownerType))
            .ge("create_time", range.startTime())
            .lt("create_time", range.endExclusiveTime());
        if (agentInstanceId != null) {
            query.eq("agent_instance_id", agentInstanceId);
        }
        String normalizedModel = normalize(model);
        if (normalizedModel != null) {
            query.eq("model_name_snapshot", normalizedModel);
        }
        return query;
    }

    private DateRange resolveRange(LocalDate startDate, LocalDate endDate) {
        LocalDate end = endDate == null ? LocalDate.now() : endDate;
        LocalDate start = startDate == null ? end.minusDays(DEFAULT_RANGE_DAYS - 1) : startDate;
        if (start.isAfter(end)) {
            LocalDate tmp = start;
            start = end;
            end = tmp;
        }
        return new DateRange(start, end);
    }

    private String normalizeOwnerType(String ownerType) {
        String normalized = normalize(ownerType);
        return normalized == null ? DEFAULT_OWNER_TYPE : normalized.toUpperCase();
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Long readLong(Map<String, Object> row, String... keys) {
        Long value = readNullableLong(row, keys);
        return value == null ? 0L : value;
    }

    private Long readNullableLong(Map<String, Object> row, String... keys) {
        if (row == null || row.isEmpty() || keys == null || keys.length == 0) {
            return null;
        }
        for (String key : keys) {
            if (key == null || row.get(key) == null) {
                continue;
            }
            Object value = row.get(key);
            if (value instanceof Long longValue) {
                return longValue;
            }
            if (value instanceof Integer integerValue) {
                return integerValue.longValue();
            }
            if (value instanceof BigDecimal decimalValue) {
                return decimalValue.longValue();
            }
            if (value instanceof Number numberValue) {
                return numberValue.longValue();
            }
            if (value instanceof String stringValue) {
                try {
                    return Long.parseLong(stringValue);
                } catch (NumberFormatException ignored) {
                    return null;
                }
            }
        }
        return null;
    }

    private BigDecimal readDecimal(Map<String, Object> row, String... keys) {
        if (row == null || row.isEmpty() || keys == null || keys.length == 0) {
            return BigDecimal.ZERO;
        }
        for (String key : keys) {
            if (key == null || row.get(key) == null) {
                continue;
            }
            Object value = row.get(key);
            if (value instanceof BigDecimal decimalValue) {
                return decimalValue;
            }
            if (value instanceof Number numberValue) {
                return BigDecimal.valueOf(numberValue.doubleValue());
            }
            if (value instanceof String stringValue) {
                try {
                    return new BigDecimal(stringValue);
                } catch (NumberFormatException ignored) {
                    return BigDecimal.ZERO;
                }
            }
        }
        return BigDecimal.ZERO;
    }

    private String readString(Map<String, Object> row, String key) {
        if (row == null || key == null) {
            return null;
        }
        Object value = row.get(key);
        return value == null ? null : value.toString();
    }

    private LocalDate readLocalDate(Map<String, Object> row, String key) {
        if (row == null || key == null) {
            return null;
        }
        Object value = row.get(key);
        if (value == null) {
            return null;
        }
        if (value instanceof LocalDate localDate) {
            return localDate;
        }
        if (value instanceof Date sqlDate) {
            return sqlDate.toLocalDate();
        }
        if (value instanceof Timestamp timestamp) {
            return timestamp.toLocalDateTime().toLocalDate();
        }
        if (value instanceof LocalDateTime dateTime) {
            return dateTime.toLocalDate();
        }
        if (value instanceof String stringValue) {
            try {
                return LocalDate.parse(stringValue);
            } catch (Exception ignored) {
                return null;
            }
        }
        return null;
    }

    private record DateRange(LocalDate start, LocalDate endInclusive) {
        LocalDateTime startTime() {
            return start.atStartOfDay();
        }

        LocalDateTime endExclusiveTime() {
            return endInclusive.plusDays(1).atStartOfDay();
        }
    }
}
