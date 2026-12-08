package com.example.backend;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.assertj.MockMvcTester;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class HealthTest {

	@Autowired
	private MockMvcTester mvc;

	@Test
	void healthIncludesDatabase() {
		var json = assertThat(mvc.get().uri("/actuator/health")).hasStatusOk().bodyJson();
		json.extractingPath("$.status").isEqualTo("UP");
		json.extractingPath("$.components.db.status").isEqualTo("UP");
	}

}
