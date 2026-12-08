package com.example.backend.board.dto;

/** カードを完了したときに返す形。totalCompleted は、今回を含むこれまでの合計 */
public record CompleteCardResponse(long totalCompleted) {
}
