package com.example.backend.board.dto;

import java.util.List;

/** リストと、中のカード */
public record ListDto(Long id, String name, int position, List<CardDto> cards) {
}
