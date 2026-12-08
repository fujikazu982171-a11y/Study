package com.example.backend.board;

import org.springframework.http.HttpStatus;
import org.springframework.web.ErrorResponseException;

/** 指定されたカード・リスト・ラベルがないとき。Spring が 404 の応答にする */
public class NotFoundException extends ErrorResponseException {

	private static final long serialVersionUID = 1L;

	public NotFoundException() {
		super(HttpStatus.NOT_FOUND);
	}

}
