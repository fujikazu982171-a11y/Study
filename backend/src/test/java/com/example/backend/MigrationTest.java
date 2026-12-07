package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigrationTest {

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	void initialListsAreRegistered() {
		List<String> names = jdbc.queryForList("select name from lists order by position", String.class);
		assertThat(names).containsExactly("未着手", "作業中", "完了");
	}

	@Test
	void fourLabelsAreRegistered() {
		// 他のテストが追加するラベルは除いて確認する
		List<String> colors = jdbc.queryForList(
			"select color from labels where name in ('赤', '黄', '緑', '青') order by id", String.class);
		assertThat(colors).containsExactly("red", "yellow", "green", "blue");
	}

	@Test
	void deletingListAndCardKeepsLabel() {
		Long listId = jdbc.queryForObject("insert into lists (name, position) values ('x', 99) returning id", Long.class);
		Long cardId = jdbc.queryForObject(
			"insert into cards (list_id, title, position) values (?, 't', 1) returning id", Long.class, listId);
		Long labelId = jdbc.queryForObject("insert into labels (name, color) values ('l', 'red') returning id", Long.class);
		jdbc.update("insert into card_labels (card_id, label_id) values (?, ?)", cardId, labelId);

		jdbc.update("delete from lists where id = ?", listId);

		assertThat(jdbc.queryForObject("select count(*) from cards where id = ?", Integer.class, cardId)).isZero();
		assertThat(jdbc.queryForObject("select count(*) from card_labels", Integer.class)).isZero();
		assertThat(jdbc.queryForObject("select count(*) from labels where id = ?", Integer.class, labelId)).isEqualTo(1);
	}

}
