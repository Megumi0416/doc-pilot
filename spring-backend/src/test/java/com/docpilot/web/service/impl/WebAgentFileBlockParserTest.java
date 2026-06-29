package com.docpilot.web.service.impl;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WebAgentFileBlockParserTest {

    private final WebAgentFileBlockParser parser = new WebAgentFileBlockParser();

    @Test
    void parseFileBlocksKeepsOnlySafeWorkspaceRelativePaths() {
        var blocks = parser.parse("""
            已生成：
            [file]outputs/result.xlsx[/file]
            [file]/opt/workspace/web/1/2/secret.txt[/file]
            [file]../secret.txt[/file]
            """);

        assertEquals(1, blocks.size());
        assertEquals("outputs/result.xlsx", blocks.get(0).filename());
        assertEquals("result.xlsx", blocks.get(0).displayName());
    }

    @Test
    void serializeFileBlocksReturnsEmptyArrayForNoFiles() {
        assertTrue(parser.parse(null).isEmpty());
        assertTrue(parser.parse("没有文件").isEmpty());
    }
}
