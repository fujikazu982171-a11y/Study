package com.example.backend.board;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.board.dto.LabelDto;

/** ラベル（優先度）の読み取り */
@Service
@Transactional(readOnly = true)
public class LabelService {

	private final LabelRepository labels;

	public LabelService(LabelRepository labels) {
		this.labels = labels;
	}

	public List<LabelDto> getLabels() {
		return labels.findAllByOrderByIdAsc().stream().map(LabelDto::from).toList();
	}

}
