package com.example.backend.board;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.backend.board.dto.LabelDto;

/** ラベル（優先度）の一覧を返すAPI */
@RestController
public class LabelController {

	private final LabelService service;

	public LabelController(LabelService service) {
		this.service = service;
	}

	@GetMapping("/api/labels")
	public List<LabelDto> labels() {
		return service.getLabels();
	}

}
