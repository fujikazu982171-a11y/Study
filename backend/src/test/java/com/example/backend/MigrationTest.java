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
	void threePriorityLabelsAreRegistered() {
		// 他のテストが追加するラベルは除いて確認する
		List<String> colors = jdbc.queryForList(
			"select color from labels where name in ('高', '中', '低') order by id", String.class);
		assertThat(colors).containsExactly("red", "yellow", "blue");
	}

	@Test
	void deletingListAndCardKeepsLabel() {
		Long listId = insert("insert into lists (name, position) values ('x', 99) returning id");
		Long cardId = insert("insert into cards (list_id, title, position) values (?, 't', 1) returning id", listId);
		Long labelId = insert("insert into labels (name, color) values ('l', 'red') returning id");
		jdbc.update("insert into card_labels (card_id, label_id) values (?, ?)", cardId, labelId);

		jdbc.update("delete from lists where id = ?", listId);

		assertThat(count("select count(*) from cards where id = ?", cardId)).isZero();
		assertThat(count("select count(*) from card_labels")).isZero();
		assertThat(count("select count(*) from labels where id = ?", labelId)).isEqualTo(1);
	}

	private Long insert(String sql, Object... args) {
		return jdbc.queryForObject(sql, Long.class, args);
	}

	private Integer count(String sql, Object... args) {
		return jdbc.queryForObject(sql, Integer.class, args);
	}

}
