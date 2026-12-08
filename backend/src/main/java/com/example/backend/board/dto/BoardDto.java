package com.example.backend.board.dto;

import java.util.List;

/** ボード全体 */
public record BoardDto(List<ListDto> lists) {
}
