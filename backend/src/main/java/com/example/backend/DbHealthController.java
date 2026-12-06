package com.example.backend;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** バックエンドからデータベースに接続できるかを確認するためのAPI */
@RestController
public class DbHealthController {

	private final JdbcTemplate jdbcTemplate;

	public DbHealthController(JdbcTemplate jdbcTemplate) {
		this.jdbcTemplate = jdbcTemplate;
	}

	@GetMapping("/api/health/db")
	public ResponseEntity<Map<String, String>> health() {
		try {
			String version = jdbcTemplate.queryForObject("select version()", String.class);
			return ResponseEntity.ok(Map.of("status", "ok", "database", String.valueOf(version)));
		} catch (RuntimeException e) {
			return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("status", "error"));
		}
	}

}
