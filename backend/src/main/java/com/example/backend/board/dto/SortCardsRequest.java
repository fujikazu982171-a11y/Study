package com.example.backend.board.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotNull;

/** リスト内のカードを並べ替えるときに受け取る形。by は何の順に並べるか */
public record SortCardsRequest(@NotNull Key by) {

	public enum Key {

		/** 期限が早い順 */
		@JsonProperty("dueDate")
		DUE_DATE,

		/** 優先度が高い順 */
		@JsonProperty("priority")
		PRIORITY

	}

}
